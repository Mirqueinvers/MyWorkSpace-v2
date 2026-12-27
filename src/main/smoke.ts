import { app } from 'electron'
import { DEFAULT_REMINDER_TIME, type ReminderInput, type XrayStudyInput } from '../shared/ipc'
import { ensureDatabaseSchema, getPrisma, pingDatabase } from './db'
import {
  PATIENT_SEARCH_LIMIT,
  addPatient,
  countPatients,
  deletePatient,
  searchPatients,
  updatePatient
} from './patients'
import { addReminder, deleteReminder, listReminders } from './reminders'
import {
  addXrayStudy,
  countXrayStudies,
  deleteXrayStudy,
  listReferredBy,
  listXrayStudies,
  updateXrayStudy,
  updateXrayStudyDescription
} from './xray'

/**
 * Headless-проверка Prisma/SQLite: запускается вместо окна приложения.
 *
 *   npm run build
 *   $env:SMOKE_TEST='1'; npx electron .
 *
 * Пациенты проверяются отдельно, потому что работают с данными: на пустой базе
 * (перенос из v1 ещё не делали) проверка сама заводит проверочную строку, прогоняет
 * на ней поиск, правку и удаление и убирает её в конце, поэтому включается так:
 *
 *   $env:SMOKE_TEST='1'; $env:SMOKE_TEST_PATIENTS='1'; npx electron .
 *
 * Раздел «Рентген» проверяется так же отдельно — он тоже пишет данные (временный
 * пациент и два исследования к нему):
 *
 *   $env:SMOKE_TEST='1'; $env:SMOKE_TEST_XRAY='1'; npx electron .
 *
 * Печатает отчёт и завершает процесс кодом 0 (успех) или 1 (ошибка).
 */
async function smokeTestPatients(): Promise<void> {
  // На пустой базе искать нечего — заводим проверочного пациента через тот же метод,
  // которым это делает кнопка «Добавить пациента», и убираем строку в конце. ФИО выбрано
  // начинающимся с «а»: поиск сопоставляет приставки частей ФИО, и по этой букве дальше
  // проверяется вся выдача.
  const temporary =
    (await countPatients()) === 0
      ? await addPatient({
          lastName: 'Аверин',
          firstName: 'Антон',
          patronymic: 'Алексеевич',
          birthDate: '01.01.1970',
          address: 'адрес проверки',
          rmisPatientId: ''
        })
      : null
  // Ключ из фамилии и даты проверяет заодно, что дата легла в колонку как ДДММГГГГ.
  const searchKey = temporary === null ? null : `${temporary.lastName}${temporary.birthDate}`

  try {
    if (temporary !== null && searchKey !== null) {
      const found = await searchPatients(searchKey)
      if (!found.items.some((patient) => patient.id === temporary.id)) {
        throw new Error(
          `[smoke] patient create: пациент ${temporary.id} не находится поиском по фамилии и дате`
        )
      }
      console.log(`[smoke] patient create ok (новая строка ${temporary.id} находится поиском)`)
    }

    await runPatientChecks()

    // Удаление есть в приложении (кнопка «Удалить пациента» в правке карточки): строка
    // должна уйти и из базы, и из кэша поиска, по которому searchPatients собирает выдачу.
    // Это же и последний шаг сценария: временную строку убирает именно эта проверка.
    if (temporary !== null && searchKey !== null) {
      await deletePatient(temporary.id)
      const afterDelete = await searchPatients(searchKey)
      if (afterDelete.items.some((patient) => patient.id === temporary.id)) {
        throw new Error(
          `[smoke] patient delete: удалённый пациент ${temporary.id} остался в выдаче поиска`
        )
      }
      console.log(`[smoke] patient delete ok (строка ${temporary.id} больше не находится поиском)`)
    }
  } finally {
    if (temporary !== null) {
      // В штатном сценарии строку убирает проверка выше; сюда попадаем, если она упала
      // раньше, — тогда убираем напрямую, чтобы база осталась такой, какой была.
      try {
        await getPrisma().patient.delete({ where: { id: temporary.id } })
      } catch {
        // Уже удалено проверкой удаления — не критично для smoke-теста.
      }
      console.log('[smoke] проверочный пациент удалён — база осталась как была')
    }
  }
}

/**
 * Проверяет, что main отказал: вызов не проходит проверку и до записи в базу не доходит —
 * поэтому чистить после такого вызова нечего.
 */
async function assertRejected(label: string, run: () => Promise<unknown>): Promise<void> {
  let rejected = false
  try {
    await run()
  } catch {
    rejected = true
  }

  if (!rejected) throw new Error(`[smoke] xray: ${label} — main принял некорректные данные`)
  console.log(`[smoke] xray validation ok (${label})`)
}

/**
 * Проверка вкладки «Рентген» на временных данных: заводит пациента, привязывает к нему
 * два исследования и читает их тем же методом, что и карточка (listXrayStudies).
 * Проверяем то, на что опирается UI: порядок «свежие сверху», переносы строк в описании,
 * типы полей, пустое описание и то, что чужие строки в выдачу не попадают. Второе
 * исследование заводится боевым путём — addXrayStudy, тот же метод, что стоит за кнопкой
 * «Новое исследование»; заодно проверяются подсказки поля «Направил» (listReferredBy)
 * и отказ на некорректных данных.
 * В конце пациент удаляется — вместе с ним должны уйти и его исследования.
 */
async function smokeTestXray(): Promise<void> {
  const patient = await addPatient({
    lastName: 'Рентгенов',
    firstName: 'Иван',
    patronymic: 'Петрович',
    birthDate: '03.03.1973',
    address: 'адрес проверки рентгена',
    rmisPatientId: ''
  })
  const prisma = getPrisma()
  const description = 'Рентгенография кисти в двух проекциях.\n\nЗаключение: без патологии.'
  const study = {
    referralDiagnosis: 'Ушиб кисти',
    studyArea: 'Верхние конечности',
    studyType: 'Рентген',
    cassette: '24х30',
    studyCount: 2,
    radiationDose: '0.020',
    referredBy: 'Травматолог',
    createdAt: new Date().toISOString(),
    description
  }

  try {
    // Старое исследование: в выдаче должно стоять после нового (2030-05-05).
    await prisma.xrayStudy.create({
      data: { ...study, patientId: patient.id, studyDate: '2030-01-01' }
    })
    // Второе исследование заводится боевым путём — тем же методом, что и кнопка «Новое
    // исследование»: так проверяется и запись, и то, что main сам ставит пустое описание
    // и created_at.
    const newStudyInput: XrayStudyInput = {
      patientId: patient.id,
      studyDate: '2030-05-05',
      referralDiagnosis: 'Профилактический осмотр',
      studyArea: 'Органы грудной клетки',
      studyType: 'Рентген',
      cassette: '35х35',
      studyCount: 1,
      radiationDose: '0.520',
      referredBy: 'Терапевт'
    }
    const created = await addXrayStudy(newStudyInput)
    if (created.id <= 0 || created.patientId !== patient.id || created.studyDate !== '2030-05-05') {
      throw new Error('[smoke] xray: addXrayStudy вернул строку не той формы')
    }

    const studies = await listXrayStudies(patient.id)
    if (studies.length !== 2) {
      throw new Error(`[smoke] xray: ждали 2 исследования, получили ${studies.length}`)
    }
    if (studies.some((item) => item.patientId !== patient.id)) {
      throw new Error('[smoke] xray: в выдачу попали исследования другого пациента')
    }
    if (studies[0].studyDate !== '2030-05-05' || studies[1].studyDate !== '2030-01-01') {
      throw new Error(
        `[smoke] xray: порядок не «свежие сверху» (${studies.map((item) => item.studyDate).join(', ')})`
      )
    }
    if (studies[0].description !== '') {
      throw new Error('[smoke] xray: пустое описание пришло не пустым')
    }
    if (studies[1].description !== description) {
      throw new Error('[smoke] xray: описание искажено (переносы строк не сохранились)')
    }
    const newer = studies[0]
    if (
      newer.studyCount !== 1 ||
      newer.cassette !== '35х35' ||
      newer.radiationDose !== '0.520' ||
      newer.referredBy !== 'Терапевт' ||
      newer.studyType !== 'Рентген' ||
      newer.studyArea !== 'Органы грудной клетки' ||
      newer.referralDiagnosis !== 'Профилактический осмотр'
    ) {
      throw new Error('[smoke] xray: поля исследования разошлись с записанными')
    }
    if ((await countXrayStudies()) < 2) {
      throw new Error('[smoke] xray: count не увидел заведённые исследования')
    }
    console.log('[smoke] xray studies ok (2 исследования, свежие сверху)')

    // Сохранение описания из окна исследования: текст ложится в ту же колонку description
    // и читается оттуда без искажений — на это опирается кнопка «Сохранить» в окне.
    const savedDescription = 'Рентгенография кисти.\n\nЗаключение: без патологии.'
    const updated = await updateXrayStudyDescription(newer.id, savedDescription)
    if (updated.description !== savedDescription) {
      throw new Error('[smoke] xray: сохранение описания вернуло не тот текст')
    }
    const reread = await listXrayStudies(patient.id)
    if (reread[0].description !== savedDescription) {
      throw new Error('[smoke] xray: описание не читается списком после сохранения')
    }
    console.log('[smoke] xray description save ok (описание ложится в строку исследования)')

    // Подсказки поля «Направил»: список собирается из значений колонки (заведённые выше врачи
    // должны в нём быть — как и значения из v1) и отсортирован по-русски, а не по байтам.
    const referredBy = await listReferredBy()
    if (!referredBy.includes('Терапевт') || !referredBy.includes('Травматолог')) {
      throw new Error(
        `[smoke] xray: в подсказках «Направил» нет заведённых значений (${referredBy.join(', ')})`
      )
    }
    const sortedReferredBy = [...referredBy].sort((a, b) => a.localeCompare(b, 'ru'))
    if (referredBy.join('\u0000') !== sortedReferredBy.join('\u0000')) {
      throw new Error('[smoke] xray: подсказки «Направил» пришли не отсортированными по-русски')
    }
    console.log(`[smoke] xray referred-by ok (${referredBy.length} значений, заведённые видны)`)

    // Правка полей из формы «Редактирование исследования»: колонки строки меняются, а описание,
    // набранное в окне исследования, остаётся на месте — форма его не показывает и не трогает.
    const editStudyInput = {
      studyDate: '2030-06-06',
      referralDiagnosis: 'Перелом луча в типичном месте',
      studyArea: 'Верхние конечности',
      studyType: 'Урография',
      cassette: '24х30',
      studyCount: 3,
      radiationDose: '0.100',
      referredBy: 'Хирург'
    }
    const edited = await updateXrayStudy(newer.id, editStudyInput)
    if (
      edited.id !== newer.id ||
      edited.patientId !== patient.id ||
      edited.studyDate !== editStudyInput.studyDate ||
      edited.referralDiagnosis !== editStudyInput.referralDiagnosis ||
      edited.studyArea !== editStudyInput.studyArea ||
      edited.studyType !== editStudyInput.studyType ||
      edited.cassette !== editStudyInput.cassette ||
      edited.studyCount !== editStudyInput.studyCount ||
      edited.radiationDose !== editStudyInput.radiationDose ||
      edited.referredBy !== editStudyInput.referredBy
    ) {
      throw new Error('[smoke] xray: правка полей исследования вернула строку не той формы')
    }
    if (edited.description !== savedDescription) {
      throw new Error('[smoke] xray: правка полей стёрла описание исследования')
    }
    console.log('[smoke] xray study update ok (поля правятся, описание на месте)')

    // Удаление из правки той же формы: уходит только своя строка, соседние исследования
    // пациента остаются на месте.
    const removable = await addXrayStudy({ ...newStudyInput, studyDate: '2030-07-07' })
    await deleteXrayStudy(removable.id)
    const afterDelete = await listXrayStudies(patient.id)
    if (afterDelete.some((item) => item.id === removable.id)) {
      throw new Error('[smoke] xray: удалённое исследование осталось в списке')
    }
    if (afterDelete.length !== 2) {
      throw new Error(
        `[smoke] xray: после удаления ждали 2 исследования, а не ${afterDelete.length}`
      )
    }
    console.log('[smoke] xray study delete ok (строка уходит, соседние исследования на месте)')

    // Некорректные данные main не принимает: проверки те же, что стоят на пути формы, и
    // ни одна из них не доходит до записи — чистить после отказов нечего.
    await assertRejected('дата без такого дня', () =>
      addXrayStudy({ ...newStudyInput, studyDate: '2030-02-31' })
    )
    await assertRejected('число снимков вне списка', () =>
      addXrayStudy({ ...newStudyInput, studyCount: 7 })
    )
    await assertRejected('область не из списка', () =>
      addXrayStudy({ ...newStudyInput, studyArea: 'Что-то своё' })
    )
    await assertRejected('неизвестный пациент', () =>
      addXrayStudy({ ...newStudyInput, patientId: -1 })
    )
    await assertRejected('некорректный id исследования', () =>
      updateXrayStudyDescription(0, 'текст')
    )
    await assertRejected('правка: кассета с латинской «x»', () =>
      updateXrayStudy(newer.id, { ...editStudyInput, cassette: '30x40' })
    )
    await assertRejected('правка: число снимков вне списка', () =>
      updateXrayStudy(newer.id, { ...editStudyInput, studyCount: 12 })
    )
    await assertRejected('правка: некорректный id исследования', () =>
      updateXrayStudy(0, editStudyInput)
    )
    await assertRejected('правка: исследования нет в базе', () =>
      updateXrayStudy(2147483647, editStudyInput)
    )
    await assertRejected('удаление: некорректный id исследования', () => deleteXrayStudy(0))
    await assertRejected('удаление: исследования нет в базе', () => deleteXrayStudy(2147483647))

    // Удаление пациента уносит и его исследования: строки не должны остаться без пациента.
    await deletePatient(patient.id)
    const orphans = await prisma.xrayStudy.count({ where: { patientId: patient.id } })
    if (orphans !== 0) {
      throw new Error(`[smoke] xray: после удаления пациента осталось ${orphans} исследований`)
    }
    console.log('[smoke] xray cascade ok (исследования ушли вместе с пациентом)')
  } finally {
    // Сюда попадаем, если проверка упала раньше удаления: убираем строки, чтобы база
    // осталась такой, какой была. Повторное удаление не мешает — записей уже нет.
    try {
      await deletePatient(patient.id)
    } catch {
      // Пациента уже удалили проверкой выше — не критично для smoke-теста.
    }
  }
}

async function runPatientChecks(): Promise<void> {
  const any = await searchPatients('а')
  if (any.items.length === 0) {
    throw new Error('[smoke] patient search: в таблице patients нет подходящих данных')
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

    if (process.env.SMOKE_TEST_XRAY === '1') {
      await smokeTestXray()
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
