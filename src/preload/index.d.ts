import { ElectronAPI } from '@electron-toolkit/preload'

export interface WindowControlsApi {
  minimize: () => void
  toggleMaximize: () => void
  close: () => void
  isMaximized: () => Promise<boolean>
  onMaximizedChange: (listener: (isMaximized: boolean) => void) => () => void
}

export interface Api {
  windowControls: WindowControlsApi
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: Api
  }
}
