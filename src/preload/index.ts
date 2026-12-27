import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type {
  Api,
  PatientDto,
  PatientInput,
  PatientSearchResult,
  ReminderDto,
  ReminderInput,
  XrayStudyDto,
  XrayStudyInput,
  XrayStudyUpdateInput
} from '@shared/ipc'

// Кастомный titlebar: методы управления окном и подписка на смену состояния.
const windowControls = {
  minimize: (): void => {
    ipcRenderer.send('window:minimize')
  },
  toggleMaximize: (): void => {
    ipcRenderer.send('window:toggle-maximize')
  },
  close: (): void => {
    ipcRenderer.send('window:close')
  },
  isMaximized: (): Promise<boolean> => {
    return ipcRenderer.invoke('window:is-maximized') as Promise<boolean>
  },
  onMaximizedChange: (listener: (isMaximized: boolean) => void): (() => void) => {
    const wrapped = (_event: Electron.IpcRendererEvent, isMaximized: boolean): void => {
      listener(isMaximized)
    }
    ipcRenderer.on('window:maximized-changed', wrapped)
    return () => {
      ipcRenderer.removeListener('window:maximized-changed', wrapped)
    }
  }
}

// Напоминания: чтение/запись идут в main process (там БД и планировщик уведомлений).
const reminders = {
  list: (): Promise<ReminderDto[]> => {
    return ipcRenderer.invoke('reminders:list') as Promise<ReminderDto[]>
  },
  add: (input: ReminderInput): Promise<ReminderDto> => {
    return ipcRenderer.invoke('reminders:add', input) as Promise<ReminderDto>
  },
  delete: (id: string): Promise<void> => {
    return ipcRenderer.invoke('reminders:delete', id) as Promise<void>
  },
  onChanged: (listener: () => void): (() => void) => {
    const wrapped = (): void => {
      listener()
    }
    ipcRenderer.on('reminders:changed', wrapped)
    return () => {
      ipcRenderer.removeListener('reminders:changed', wrapped)
    }
  }
}

// Пациенты: поиск, создание и правки выполняются в main process (там БД).
const patients = {
  search: (query: string): Promise<PatientSearchResult> => {
    return ipcRenderer.invoke('patients:search', query) as Promise<PatientSearchResult>
  },
  count: (): Promise<number> => {
    return ipcRenderer.invoke('patients:count') as Promise<number>
  },
  add: (input: PatientInput): Promise<PatientDto> => {
    return ipcRenderer.invoke('patients:add', input) as Promise<PatientDto>
  },
  update: (id: number, input: PatientInput): Promise<PatientDto> => {
    return ipcRenderer.invoke('patients:update', id, input) as Promise<PatientDto>
  },
  delete: (id: number): Promise<void> => {
    return ipcRenderer.invoke('patients:delete', id) as Promise<void>
  }
}

// Рентген: чтение исследований пациента, заведение нового, правка и удаление строки, сохранение
// описания (таблица xray_studies в main process). studies/count — то, что показывает вкладка
// «Рентген»; referredBy — подсказки поля «Направил» в форме исследования.
const xray = {
  studies: (patientId: number): Promise<XrayStudyDto[]> => {
    return ipcRenderer.invoke('xray:studies', patientId) as Promise<XrayStudyDto[]>
  },
  count: (): Promise<number> => {
    return ipcRenderer.invoke('xray:count') as Promise<number>
  },
  referredBy: (): Promise<string[]> => {
    return ipcRenderer.invoke('xray:referred-by') as Promise<string[]>
  },
  add: (input: XrayStudyInput): Promise<XrayStudyDto> => {
    return ipcRenderer.invoke('xray:add', input) as Promise<XrayStudyDto>
  },
  update: (id: number, input: XrayStudyUpdateInput): Promise<XrayStudyDto> => {
    return ipcRenderer.invoke('xray:update', id, input) as Promise<XrayStudyDto>
  },
  delete: (id: number): Promise<void> => {
    return ipcRenderer.invoke('xray:delete', id) as Promise<void>
  },
  updateDescription: (id: number, description: string): Promise<XrayStudyDto> => {
    return ipcRenderer.invoke('xray:update-description', id, description) as Promise<XrayStudyDto>
  }
}

// Явная типизация по контракту: если объект разойдётся с Api, сборка упадёт.
const api: Api = {
  windowControls,
  reminders,
  patients,
  xray
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
