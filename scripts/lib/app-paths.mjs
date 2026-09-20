/**
 * Общие пути для служебных скриптов (scripts/*).
 *
 * Скрипты запускаются обычным Node.js, а не в Electron, поэтому путь к каталогу
 * userData приходится повторять так же, как это делает Electron в main-процессе:
 * каталог называется по productName из package.json, иначе — по name.
 */

import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

/** Корень проекта (сами скрипты лежат в scripts/ или scripts/lib/). */
export const PROJECT_ROOT = join(import.meta.dirname, '..', '..')

/** Имя файла рантайм-базы приложения (см. src/main/db.ts). */
export const APP_DB_FILE = 'myworkspace.db'

/** Путь к рантайм-базе приложения: аналог app.getPath('userData') + APP_DB_FILE. */
export function defaultAppDatabasePath() {
  const manifest = JSON.parse(readFileSync(join(PROJECT_ROOT, 'package.json'), 'utf8'))
  const appName = manifest.productName ?? manifest.name

  if (process.platform === 'win32') {
    return join(process.env.APPDATA ?? homedir(), appName, APP_DB_FILE)
  }
  if (process.platform === 'darwin') {
    return join(homedir(), 'Library', 'Application Support', appName, APP_DB_FILE)
  }
  return join(process.env.XDG_CONFIG_HOME ?? join(homedir(), '.config'), appName, APP_DB_FILE)
}
