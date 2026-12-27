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
import { disconnectPrisma, ensureDatabaseSchema } from './db'
import type {
  PatientInput,
  ReminderInput,
  XrayStudyInput,
  XrayStudyUpdateInput
} from '../shared/ipc'
import { addPatient, countPatients, deletePatient, searchPatients, updatePatient } from './patients'
import { addReminder, deleteReminder, listReminders, startReminderScheduler } from './reminders'
import {
  addXrayStudy,
  countXrayStudies,
  deleteXrayStudy,
  listReferredBy,
  listXrayStudies,
  updateXrayStudy,
  updateXrayStudyDescription
} from './xray'
import { smokeTest } from './smoke'

/**
 * AppUserModelId обязан совпадать с appId в electron-builder.yml: от него зависит
 * привязка системных уведомлений и ярлыка приложения в Windows.
 */
const APP_USER_MODEL_ID = 'com.myworkspace.v2'

/** Главное окно приложения: нужно, чтобы поднять его при повторном запуске. */
let appWindow: BrowserWindow | null = null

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

// Пациенты: собственная таблица v2 (patients) — приложение ищет, создаёт и правит
// строки в ней; данные из v1 приносит разовый `npm run db:import`.
function registerPatientIpc(): void {
  ipcMain.handle('patients:search', async (_event, query: string) => {
    return searchPatients(query)
  })

  ipcMain.handle('patients:count', async () => {
    return countPatients()
  })

  ipcMain.handle('patients:add', async (_event, input: PatientInput) => {
    return addPatient(input)
  })

  ipcMain.handle('patients:update', async (_event, id: number, input: PatientInput) => {
    return updatePatient(id, input)
  })

  ipcMain.handle('patients:delete', async (_event, id: number) => {
    await deletePatient(id)
  })
}

// Рентген: таблица xray_studies — чтение исследований пациента, заведение нового (форма
// в навигаторе разделов карты), правка и удаление строки (та же форма по карандашу в строке
// списка) и сохранение описания (окно исследования).
function registerXrayIpc(): void {
  ipcMain.handle('xray:studies', async (_event, patientId: number) => {
    return listXrayStudies(patientId)
  })

  ipcMain.handle('xray:count', async () => {
    return countXrayStudies()
  })

  // Подсказки поля «Направил»: уникальные значения referred_by по всей базе.
  ipcMain.handle('xray:referred-by', async () => {
    return listReferredBy()
  })

  ipcMain.handle('xray:add', async (_event, input: XrayStudyInput) => {
    return addXrayStudy(input)
  })

  ipcMain.handle('xray:update', async (_event, id: number, input: XrayStudyUpdateInput) => {
    return updateXrayStudy(id, input)
  })

  ipcMain.handle('xray:delete', async (_event, id: number) => {
    await deleteXrayStudy(id)
  })

  ipcMain.handle('xray:update-description', async (_event, id: number, description: string) => {
    return updateXrayStudyDescription(id, description)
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
  appWindow = mainWindow
  mainWindow.on('closed', () => {
    appWindow = null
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

// Один экземпляр приложения: иначе работают два планировщика напоминаний (дубли
// системных уведомлений) и два процесса пишут в один файл SQLite.
// В режиме smoke-теста блокировку не берём — он должен запускаться независимо
// от того, открыто ли приложение у пользователя.
const isSmokeTest = process.env.SMOKE_TEST === '1'
const hasSingleInstanceLock = isSmokeTest || app.requestSingleInstanceLock()

if (!hasSingleInstanceLock) {
  // Второй экземпляр: выходим сразу, окно поднимет уже запущенное приложение.
  app.quit()
} else {
  app.on('second-instance', () => {
    if (appWindow === null || appWindow.isDestroyed()) return
    if (appWindow.isMinimized()) appWindow.restore()
    appWindow.focus()
  })

  // This method will be called when Electron has finished
  // initialization and is ready to create browser windows.
  // Some APIs can only be used after this event occurs.
  app.whenReady().then(async () => {
    // Set app user model id for windows (совпадает с appId в electron-builder.yml)
    electronApp.setAppUserModelId(APP_USER_MODEL_ID)

    // Default open or close DevTools by F12 in development
    // and ignore CommandOrControl + R in production.
    // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
    app.on('browser-window-created', (_, window) => {
      optimizer.watchWindowShortcuts(window)
    })

    if (isSmokeTest) {
      await smokeTest()
      return
    }

    registerWindowControls()
    await ensureDatabaseSchema()
    registerReminderIpc()
    registerPatientIpc()
    registerXrayIpc()
    createWindow()
    startReminderScheduler(broadcastRemindersChanged)

    app.on('activate', function () {
      // On macOS it's common to re-create a window in the app when the
      // dock icon is clicked and there are no other windows open.
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })

  // Закрываем соединение с SQLite перед выходом приложения.
  app.on('will-quit', () => {
    void disconnectPrisma()
  })

  // Quit when all windows are closed, except on macOS. There, it's common
  // for applications and their menu bar to stay active until the user quits
  // explicitly with Cmd + Q.
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit()
    }
  })
}
