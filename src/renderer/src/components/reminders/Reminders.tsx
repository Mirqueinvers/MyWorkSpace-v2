import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  DEFAULT_REMINDER_TIME,
  REMINDER_REPEATS,
  type ReminderDto,
  type ReminderRepeat
} from '@shared/ipc'
import ReminderDatePicker from './ReminderDatePicker'
import ReminderRepeatPicker from './ReminderRepeatPicker'
import ReminderTextArea from './ReminderTextArea'
import ReminderTimePicker from './ReminderTimePicker'
import Toast from '../ui/Toast'
import { isSameLocalDay, pad2, startOfDayLocal, toISODateString } from '../../lib/calendar'
import { useToast } from '../../lib/toast'

/** Подписи вариантов повторения; сам список вариантов берём из контракта. */
const REPEAT_LABELS: Record<ReminderRepeat, string> = {
  NONE: 'Не повторять',
  DAILY: 'Ежедневно',
  MONTHLY: 'Ежемесячно',
  YEARLY: 'Каждый год',
  FIRST_WORKDAY: 'Первый рабочий день месяца'
}

const REPEAT_OPTIONS = REMINDER_REPEATS.map((value) => ({ value, label: REPEAT_LABELS[value] }))

const REPEAT_SHORT_LABELS: Record<ReminderRepeat, string> = {
  NONE: 'однократно',
  DAILY: 'ежедневно',
  MONTHLY: 'ежемесячно',
  YEARLY: 'каждый год',
  FIRST_WORKDAY: '1-й раб. день месяца'
}

const nextAtFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23'
})

function formatNextAt(iso: string): string {
  return nextAtFormatter.format(new Date(iso))
}

const iconButtonClassName =
  'relative flex h-5 w-5 items-center justify-center rounded-md text-neutral-600 ' +
  'transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

function ScheduledIcon(): React.JSX.Element {
  return (
    <svg aria-hidden="true" className="h-2.75 w-2.75" viewBox="0 0 12 12">
      <path
        d="M2.25 1.5v1.5M9.75 1.5v1.5M1.75 4.5h8.5M2.75 1.5h6.5a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-6.5a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1Z"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.1"
      />
    </svg>
  )
}

/**
 * Делит напоминания на группы:
 * - активные — уже сработавшие (уведомление показано) и те, чьё время только что наступило:
 *   сработавшие остаются в списке, пока их не удалит пользователь;
 * - запланированные — ещё не сработавшие, время впереди (видны только в модальном окне);
 * - старые просроченные, которые так и не сработали (приложение было выключено),
 *   игнорируются: их чистит планировщик.
 */
function splitItems(
  items: ReminderDto[],
  now: Date
): { active: ReminderDto[]; upcoming: ReminderDto[] } {
  const todayStart = startOfDayLocal(now)
  const active: ReminderDto[] = []
  const upcoming: ReminderDto[] = []
  for (const item of items) {
    // IPC не всегда может прийти от уже обновлённого main-процесса: поле считается null.
    const firedAt = item.firedAt ?? null
    const dueAt = new Date(item.nextAt)
    if (firedAt === null && dueAt > now) {
      upcoming.push(item)
    } else if (firedAt !== null || dueAt >= todayStart) {
      active.push(item)
    }
  }
  return { active, upcoming }
}

/** Подпись под активным напоминанием: что за повтор и когда сработало/сработает. */
function activeCaption(reminder: ReminderDto, now: Date): string {
  const firedAt = reminder.firedAt ?? null
  const label = REPEAT_SHORT_LABELS[reminder.repeat]
  const hasNextOccurrence = firedAt !== null && new Date(reminder.nextAt) > now
  if (hasNextOccurrence) {
    return `${label} · следующее: ${formatNextAt(reminder.nextAt)}`
  }
  return `${label} · ${formatNextAt(reminder.nextAt)}`
}

/** Блок «Напоминания»: сворачиваемая форма добавления + список напоминаний. */
export default function Reminders(): React.JSX.Element {
  const [items, setItems] = useState<ReminderDto[]>([])
  const [expanded, setExpanded] = useState(false)
  const [scheduledOpen, setScheduledOpen] = useState(false)
  const [now, setNow] = useState(() => new Date())

  const [text, setText] = useState('')
  const [date, setDate] = useState(() => startOfDayLocal(new Date()))
  const [time, setTime] = useState('')
  const [repeat, setRepeat] = useState<ReminderRepeat>('NONE')
  const [submitting, setSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const formRef = useRef<HTMLFormElement | null>(null)
  // Плашка подтверждения добавления: текст показываем и гасим её через useToast.
  const { toast, showToast } = useToast()

  const refresh = useCallback((): void => {
    window.api.reminders
      .list()
      .then(setItems)
      .catch((error) => console.error(error))
  }, [])

  useEffect(() => {
    refresh()
    return window.api.reminders.onChanged(() => refresh())
  }, [refresh])

  // Раз в 30 секунд обновляем «сейчас»: от него зависят подписи «следующее: …»
  // и подсказка о прошедшем времени, которые иначе устаревают без перерисовки.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!scheduledOpen) return
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setScheduledOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [scheduledOpen])

  const canSubmit = text.trim().length > 0 && !submitting

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    if (!canSubmit) return
    setSubmitting(true)
    try {
      await window.api.reminders.add({
        text: text.trim(),
        date: toISODateString(date),
        time: time.trim() || undefined,
        repeat
      })
      setText('')
      setTime('')
      setRepeat('NONE')
      setDate(startOfDayLocal(new Date()))
      // Плашка появляется только по факту успеха: main проверяет данные напоминания
      // (текст, дата, повторение) и может отказать — тогда показываем ошибку.
      showToast({ tone: 'success', text: 'Напоминание добавлено' })
    } catch (error) {
      console.error(error)
      showToast({ tone: 'error', text: 'Не удалось добавить напоминание' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string): Promise<void> => {
    setDeletingId(id)
    try {
      await window.api.reminders.delete(id)
    } catch (error) {
      console.error(error)
    } finally {
      setDeletingId(null)
    }
  }

  const today = startOfDayLocal(now)
  const { active, upcoming } = splitItems(items, now)
  // Одноразовое напоминание «на сегодня» с прошедшим временем сработает сразу
  // (см. addReminder в main/reminders.ts) — предупреждаем об этом в форме.
  const currentTime = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`
  const timeAlreadyPassed =
    repeat === 'NONE' && isSameLocalDay(date, now) && (time || DEFAULT_REMINDER_TIME) <= currentTime

  return (
    <>
      <section
        aria-label="Напоминания"
        className="flex h-full w-full flex-col overflow-hidden text-left"
      >
        <header className="flex shrink-0 items-center justify-between gap-2 px-3 py-2">
          <h2 className="text-[0.7rem] font-semibold tracking-wide text-neutral-500 uppercase">
            Напоминания
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label={`Запланированные напоминания (${upcoming.length})`}
              title="Запланированные напоминания"
              onClick={() => setScheduledOpen(true)}
              className={iconButtonClassName}
            >
              <ScheduledIcon />
              {upcoming.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-neutral-900 px-0.5 text-[0.55rem] leading-none text-white tabular-nums">
                  {upcoming.length}
                </span>
              )}
            </button>
            <button
              type="button"
              aria-label={expanded ? 'Свернуть форму добавления' : 'Развернуть форму добавления'}
              title={expanded ? 'Свернуть форму' : 'Добавить напоминание'}
              onClick={() => setExpanded((value) => !value)}
              className={iconButtonClassName}
            >
              {expanded ? '−' : '+'}
            </button>
          </div>
        </header>

        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
          {expanded && (
            <form
              ref={formRef}
              onSubmit={(event) => void handleSubmit(event)}
              className="mx-3 mt-1 mb-3 flex flex-col gap-2.5 rounded-lg border border-neutral-200 bg-neutral-50 p-2.5"
            >
              <ReminderTextArea
                value={text}
                onChange={setText}
                placeholder="Текст напоминания…"
                maxLength={200}
                onSubmit={() => formRef.current?.requestSubmit()}
              />

              <ReminderDatePicker value={date} minDate={today} onSelect={setDate} />

              <ReminderTimePicker value={time} onChange={setTime} />

              {timeAlreadyPassed && (
                <p className="text-[0.62rem] leading-snug text-amber-700">
                  Время уже прошло — напомним сразу после добавления.
                </p>
              )}

              <ReminderRepeatPicker value={repeat} options={REPEAT_OPTIONS} onChange={setRepeat} />

              <button
                type="submit"
                disabled={!canSubmit}
                className="rounded-md bg-sky-700 px-2 py-1.5 text-xs font-medium text-white transition-colors duration-100 hover:bg-sky-600 focus-visible:bg-sky-600 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40"
              >
                Добавить
              </button>
            </form>
          )}
          {active.length === 0 ? (
            <p className="px-3 py-4 text-center text-[0.65rem] leading-relaxed text-neutral-400">
              Напоминаний пока нет
            </p>
          ) : (
            <ul className="divide-y divide-neutral-100">
              {active.map((reminder) => (
                <li key={reminder.id} className="group px-3 py-2">
                  <div className="flex items-start justify-between gap-2">
                    <p className="min-w-0 text-xs leading-snug wrap-break-word whitespace-pre-line text-neutral-800">
                      {reminder.text}
                    </p>
                    <button
                      type="button"
                      aria-label="Удалить напоминание"
                      title="Удалить"
                      disabled={deletingId === reminder.id}
                      onClick={() => void handleDelete(reminder.id)}
                      className="shrink-0 text-neutral-300 transition-colors duration-100 hover:text-red-600 focus-visible:text-red-600 focus-visible:outline-none disabled:opacity-40"
                    >
                      ✕
                    </button>
                  </div>
                  <p className="mt-0.5 text-[0.65rem] leading-snug text-neutral-400">
                    {activeCaption(reminder, now)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
      {scheduledOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Запланированные напоминания"
            className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/40 p-4"
            onClick={() => setScheduledOpen(false)}
          >
            <div
              className="flex max-h-full w-full max-w-sm flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl"
              onClick={(event) => event.stopPropagation()}
            >
              <header className="flex shrink-0 items-center justify-between border-b border-neutral-100 px-4 py-2.5">
                <h3 className="text-xs font-semibold tracking-wide text-neutral-800">
                  Запланированные напоминания
                </h3>
                <button
                  type="button"
                  aria-label="Закрыть"
                  title="Закрыть"
                  onClick={() => setScheduledOpen(false)}
                  className="flex h-6 w-6 items-center justify-center rounded-md text-sm leading-none text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none"
                >
                  ✕
                </button>
              </header>

              <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
                {upcoming.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs leading-relaxed text-neutral-400">
                    Запланированных напоминаний нет.
                  </p>
                ) : (
                  <ul className="divide-y divide-neutral-100">
                    {upcoming.map((reminder) => (
                      <li key={reminder.id} className="group px-4 py-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm leading-snug wrap-break-word whitespace-pre-line text-neutral-800">
                              {reminder.text}
                            </p>
                            <p className="mt-0.5 text-xs leading-snug text-neutral-400">
                              {REPEAT_SHORT_LABELS[reminder.repeat]} ·{' '}
                              {formatNextAt(reminder.nextAt)}
                            </p>
                          </div>
                          <button
                            type="button"
                            aria-label="Удалить запланированное напоминание"
                            title="Удалить"
                            disabled={deletingId === reminder.id}
                            onClick={() => void handleDelete(reminder.id)}
                            className="shrink-0 text-neutral-300 transition-colors duration-100 hover:text-red-600 focus-visible:text-red-600 focus-visible:outline-none disabled:opacity-40"
                          >
                            ✕
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Плашка рендерится порталом в body — здесь только точка её монтирования:
          пока блок напоминаний на экране, плашка и её таймер живут вместе с ним. */}
      <Toast toast={toast} />
    </>
  )
}
