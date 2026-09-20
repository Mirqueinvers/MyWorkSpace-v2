import { app } from 'electron'
import { DEFAULT_REMINDER_TIME, type ReminderInput } from '../shared/ipc'
import { ensureDatabaseSchema, pingDatabase } from './db'
import { PATIENT_SEARCH_LIMIT, searchPatients, updatePatient } from './patients'
import { addReminder, deleteReminder, listReminders } from './reminders'

/**
 * Headless-проверка Prisma/SQLite: запускается вместо окна приложения.
 *
 *   npm run build
 *   $env:SMOKE_TEST='1'; npx electron .
 *
 * Поиск по пациентам требует данных, перенесённых из v1, поэтому включается отдельно:
 *
 *   $env:SMOKE_TEST='1'; $env:SMOKE_TEST_PATIENTS='1'; npx electron .
 *
 * Печатает отчёт и завершает процесс кодом 0 (успех) или 1 (ошибка).
 */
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

  // Правка карточки проверяется без порчи данных: сохраняем те же значения (включая
  // id пациента в РМИС) и ждём их обратно. Дата рождения обязательно в формате
  // ДД.ММ.ГГГГ — тогда main переведёт её в тот же вид, в котором держит колонку,
  // и строка останется байт в байт.
  const candidate = any.items.find((patient) => /^\d{2}\.\d{2}\.\d{4}$/.test(patient.birthDate))
  if (candidate === undefined) {
    console.log('[smoke] patient update: нет строки с датой ДД.ММ.ГГГГ — проверка пропущена')
  } else {
    const updated = await updatePatient(candidate.id, {
      lastName: candidate.lastName,
      firstName: candidate.firstName,
      patronymic: candidate.patronymic,
      birthDate: candidate.birthDate,
      address: candidate.address,
      rmisPatientId: candidate.rmisPatientId === null ? '' : String(candidate.rmisPatientId)
    })
    for (const field of [
      'lastName',
      'firstName',
      'patronymic',
      'birthDate',
      'address',
      'rmisPatientId'
    ] as const) {
      if (updated[field] !== candidate[field]) {
        throw new Error(
          `[smoke] patient update: поле ${field} изменилось при сохранении тех же данных`
        )
      }
    }

    // Правка сбрасывает кэш поиска — пациент должен находиться и после неё.
    const afterUpdate = await searchPatients(candidate.lastName)
    if (!afterUpdate.items.some((patient) => patient.id === candidate.id)) {
      throw new Error(
        `[smoke] patient update: пациент ${candidate.id} не находится поиском после сохранения`
      )
    }
    console.log('[smoke] patient update roundtrip ok')
  }

  console.log(`[smoke] patient search ok (${any.total} строк по «а», образец id ${sample.id})`)
}

export async function smokeTest(): Promise<void> {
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

    // Пустое время → время по умолчанию из общего контракта.
    const withDefaultTime = await addReminder({
      text: 'default-time',
      date: '2031-06-15',
      repeat: 'NONE'
    })
    createdIds.push(withDefaultTime.id)
    if (withDefaultTime.time !== DEFAULT_REMINDER_TIME) {
      throw new Error(
        `[smoke] default time: ожидали ${DEFAULT_REMINDER_TIME}, получили ${withDefaultTime.time}`
      )
    }
    console.log(`[smoke] default time ${DEFAULT_REMINDER_TIME} ok`)

    // Одноразовое напоминание, время которого уже прошло (в UI это «сегодня, но
    // время раньше текущего»): следующего срабатывания нет — ставим его на «сейчас».
    const pastOnce = await addReminder({
      text: 'past-once',
      date: '2020-01-01',
      time: '08:00',
      repeat: 'NONE'
    })
    createdIds.push(pastOnce.id)
    if (Math.abs(new Date(pastOnce.nextAt).getTime() - Date.now()) > 2000) {
      throw new Error(
        `[smoke] past once: ожидали срабатывание «сейчас», получили ${pastOnce.nextAt}`
      )
    }
    console.log('[smoke] past once ставится на текущий момент ok')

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
