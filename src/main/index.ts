import {
  app,
  shell,
  BrowserWindow,
  ipcMain,
  type IpcMainEvent,
  type IpcMainInvokeEvent
} from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { ensureDatabaseSchema, pingDatabase } from './db'
import { PATIENT_SEARCH_LIMIT, searchPatients } from './patients'
import {
  addReminder,
  deleteReminder,
  listReminders,
  startReminderScheduler,
  type ReminderInput
} from './reminders'

function getWindowFromEvent(event: IpcMainEvent | IpcMainInvokeEvent): BrowserWindow | null {
  return BrowserWindow.fromWebContents(event.sender)
}

// Кастомный titlebar в renderer управляет окном через эти IPC-каналы.
function registerWindowControls(): void {
  ipcMain.on('window:minimize', (event) => {
    getWindowFromEvent(event)?.minimize()
  })

  ipcMain.on('window:toggle-maximize', (event) => {
    const window = getWindowFromEvent(event)
    if (!window) return
    if (window.isMaximized()) {
      window.unmaximize()
    } else {
      window.maximize()
    }
  })

  ipcMain.on('window:close', (event) => {
    getWindowFromEvent(event)?.close()
  })

  ipcMain.handle('window:is-maximized', (event) => {
    return getWindowFromEvent(event)?.isMaximized() ?? false
  })
}

/** Сообщает всем окнам, что набор напоминаний изменился (renderer обновляет список). */
function broadcastRemindersChanged(): void {
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) {
      window.webContents.send('reminders:changed')
    }
  }
}

// Напоминания: renderer работает с ними только через main process (там БД и планировщик).
function registerReminderIpc(): void {
  ipcMain.handle('reminders:list', async () => {
    return listReminders()
  })

  ipcMain.handle('reminders:add', async (_event, input: ReminderInput) => {
    const reminder = await addReminder(input)
    broadcastRemindersChanged()
    return reminder
  })

  ipcMain.handle('reminders:delete', async (_event, id: string) => {
    await deleteReminder(id)
    broadcastRemindersChanged()
  })
}

// Пациенты: поиск по таблице xray_patients (данные перенесены из v1 «как есть»).
function registerPatientIpc(): void {
  ipcMain.handle('patients:search', async (_event, query: string) => {
    return searchPatients(query)
  })
}

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    minWidth: 480,
    minHeight: 320,
    show: false,
    // Скрываем системный заголовок Windows: вместо него рисуется кастомный titlebar.
    frame: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  // Сообщаем кастомному titlebar-у об изменении состояния «развёрнуто/восстановлено»,
  // чтобы кнопка «Развернуть/Восстановить» показывала правильную иконку.
  const sendMaximizedState = (isMaximized: boolean): void => {
    if (!mainWindow.isDestroyed()) {
      mainWindow.webContents.send('window:maximized-changed', isMaximized)
    }
  }
  mainWindow.on('maximize', () => sendMaximizedState(true))
  mainWindow.on('unmaximize', () => sendMaximizedState(false))

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// Headless Prisma/SQLite check, used for local/CI verification:
//   npm run build && $env:SMOKE_TEST='1'; npx electron .
// Поиск по пациентам требует данных, перенесённых из v1, поэтому включается отдельно:
//   $env:SMOKE_TEST='1'; $env:SMOKE_TEST_PATIENTS='1'; npx electron .
async function smokeTestPatients(): Promise<void> {
  const any = await searchPatients('а')
  if (any.items.length === 0) {
    throw new Error('[smoke] patient search: в xray_patients нет подходящих данных')
  }

  const sample = any.items[0]
  if (typeof sample.id !== 'number') {
    throw new Error(`[smoke] patient search: id пришёл как ${typeof sample.id}, ожидался number`)
  }
  if (any.items.length > PATIENT_SEARCH_LIMIT || any.total < any.items.length) {
    throw new Error(
      `[smoke] patient search: некорректные total/items (${any.total}/${any.items.length})`
    )
  }

  // SQLite LIKE не сворачивает регистр кириллицы, поэтому проверяем напрямую.
  const lastName = sample.lastName
  const [lower, upper] = await Promise.all([
    searchPatients(lastName.toLocaleLowerCase('ru')),
    searchPatients(lastName.toLocaleUpperCase('ru'))
  ])
  if (lower.total === 0 || lower.total !== upper.total) {
    throw new Error(
      `[smoke] patient search: регистр влияет на результат (${lower.total} vs ${upper.total})`
    )
  }

  // Ключ — это ФИО (можно приставками и без пробелов) плюс дата рождения.
  // Проверяем ровно те формы, что нужны в работе: «кдю12101990», «кузнецов12101990»,
  // «кузнецов дмитрий12101990», полное ФИО с датой, полное ФИО и одна дата.
  const nameParts = [sample.lastName, sample.firstName, sample.patronymic].filter(Boolean)
  const initials = nameParts.map((part) => part.slice(0, 1)).join('')
  const fullName = nameParts.join(' ')
  const digits = sample.birthDate.replace(/\D/g, '')

  const keys: ReadonlyArray<[string, string]> = [
    ['инициалы + дата', `${initials}${digits}`],
    ['фамилия + дата', `${sample.lastName}${digits}`],
    ['фамилия и имя + дата', `${nameParts.slice(0, 2).join(' ')}${digits}`],
    ['ФИО + дата', `${fullName}${digits}`],
    ['ФИО', fullName],
    ['одна дата', digits]
  ]

  for (const [label, key] of keys) {
    const found = await searchPatients(key)
    if (!found.items.some((patient) => patient.id === sample.id)) {
      throw new Error(
        `[smoke] patient search: ключ «${key}» (${label}) не нашёл пациента ${sample.id}`
      )
    }
  }

  // Дата в ключе должна реально ограничивать выдачу: раньше слово вида
  // «кузнецов12101990» совпадало по одной лишь дате, а фамилия игнорировалась.
  const otherDigits = digits === '01011900' ? '02021900' : '01011900'
  const wrongDate = await searchPatients(`${sample.lastName}${otherDigits}`)
  if (wrongDate.items.some((patient) => patient.id === sample.id)) {
    throw new Error('[smoke] patient search: дата в ключе игнорируется')
  }

  const garbage = await searchPatients('щщщщщщщщ')
  if (garbage.total !== 0) {
    throw new Error(`[smoke] patient search: мусорный запрос дал ${garbage.total} совпадений`)
  }

  console.log(`[smoke] patient search ok (${any.total} строк по «а», образец id ${sample.id})`)
}

async function smokeTest(): Promise<void> {
  const createdIds: string[] = []
  const assertNextAt = async (
    input: ReminderInput,
    expected: Date,
    label: string
  ): Promise<void> => {
    const created = await addReminder(input)
    createdIds.push(created.id)
    const nextAt = new Date(created.nextAt)
    const matches = Math.abs(nextAt.getTime() - expected.getTime()) < 1000
    if (!matches) {
      throw new Error(
        `[smoke] ${label}: expected ${expected.toISOString()}, got ${nextAt.toISOString()}`
      )
    }
    console.log(`[smoke] ${label} ok`)
  }

  try {
    await ensureDatabaseSchema()
    await pingDatabase()

    // Одноразовое напоминание в будущем: сработает в выбранную дату и время.
    await assertNextAt(
      { text: 'once', date: '2031-06-15', time: '08:00', repeat: 'NONE' },
      new Date(2031, 5, 15, 8, 0),
      'once future date'
    )

    // Пустое время → по умолчанию 08:00.
    const defaultTime = await addReminder({
      text: 'default-time',
      date: '2031-06-15',
      repeat: 'NONE'
    })
    createdIds.push(defaultTime.id)
    if (defaultTime.time !== '08:00') {
      throw new Error(`[smoke] default time: expected 08:00, got ${defaultTime.time}`)
    }
    console.log('[smoke] default time 08:00 ok')

    // Ежедневно: следующее срабатывание — в выбранный день (если он ещё впереди).
    await assertNextAt(
      { text: 'daily', date: '2031-06-15', time: '08:00', repeat: 'DAILY' },
      new Date(2031, 5, 15, 8, 0),
      'daily start'
    )

    // Ежемесячно 31-го числа: в коротком месяце срабатывает в последний день.
    await assertNextAt(
      { text: 'monthly-31', date: '2030-01-31', time: '08:00', repeat: 'MONTHLY' },
      new Date(2030, 0, 31, 8, 0),
      'monthly same month'
    )

    // Ежегодно 29 февраля: високосный год.
    await assertNextAt(
      { text: 'yearly-leap', date: '2032-02-29', time: '08:00', repeat: 'YEARLY' },
      new Date(2032, 1, 29, 8, 0),
      'yearly leap day'
    )

    // Первый рабочий день месяца: 1 октября 2030 — вторник (рабочий день).
    await assertNextAt(
      { text: 'first-workday', date: '2030-10-20', time: '08:00', repeat: 'FIRST_WORKDAY' },
      new Date(2030, 9, 1, 8, 0),
      'first working day'
    )

    // Список и удаление.
    for (const id of createdIds) {
      await deleteReminder(id)
    }
    const reminders = await listReminders()
    console.log(`[smoke] prisma/sqlite ok; reminders roundtrip ok (${reminders.length} in list)`)

    if (process.env.SMOKE_TEST_PATIENTS === '1') {
      await smokeTestPatients()
    }

    app.exit(0)
  } catch (error) {
    for (const id of createdIds) {
      try {
        await deleteReminder(id)
      } catch {
        // Уже удалено — не критично для smoke-теста.
      }
    }
    console.error('[smoke] prisma/sqlite failed:', error)
    app.exit(1)
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(async () => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  if (process.env.SMOKE_TEST === '1') {
    smokeTest()
    return
  }

  registerWindowControls()
  await ensureDatabaseSchema()
  registerReminderIpc()
  registerPatientIpc()
  createWindow()
  startReminderScheduler(broadcastRemindersChanged)

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
