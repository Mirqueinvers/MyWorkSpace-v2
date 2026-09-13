import { ElectronAPI } from '@electron-toolkit/preload'
import type { Api } from './types'

export type {
  ReminderRepeat,
  ReminderDto,
  ReminderInput,
  RemindersApi,
  WindowControlsApi,
  PatientDto,
  PatientSearchResult,
  PatientsApi,
  Api
} from './types'

declare global {
  interface Window {
    electron: ElectronAPI
    api: Api
  }
}
