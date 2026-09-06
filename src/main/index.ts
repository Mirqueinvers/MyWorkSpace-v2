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
import { pingDatabase } from './db'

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
async function smokeTest(): Promise<void> {
  try {
    await pingDatabase()
    console.log('[smoke] prisma/sqlite ok')
    app.exit(0)
  } catch (error) {
    console.error('[smoke] prisma/sqlite failed:', error)
    app.exit(1)
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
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
  createWindow()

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
