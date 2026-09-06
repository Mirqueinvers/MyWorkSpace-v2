import { useCallback, useEffect, useState } from 'react'
import ReminderDatePicker from './ReminderDatePicker'
import { startOfDayLocal, toISODateString } from '../lib/calendar'

type ReminderRepeat = 'NONE' | 'DAILY' | 'MONTHLY' | 'YEARLY' | 'FIRST_WORKDAY'

interface ReminderItem {
  id: string
  text: string
  date: string
  time: string
  repeat: ReminderRepeat
  nextAt: string
  createdAt: string
}

const REPEAT_OPTIONS: ReadonlyArray<{ value: ReminderRepeat; label: string }> = [
  { value: 'NONE', label: 'Не повторять' },
  { value: 'DAILY', label: 'Ежедневно' },
  { value: 'MONTHLY', label: 'Ежемесячно' },
  { value: 'YEARLY', label: 'Каждый год' },
  { value: 'FIRST_WORKDAY', label: 'Первый рабочий день месяца' }
]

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

const fieldLabelClassName = 'text-[0.62rem] leading-none text-neutral-500'
const fieldInputClassName =
  'w-full rounded-md border border-neutral-300 bg-white px-2 py-1 text-xs text-neutral-900 ' +
  'outline-none transition-colors placeholder:text-neutral-400 focus:border-neutral-500'

/** Блок «Напоминания»: сворачиваемая форма добавления + список напоминаний. */
export default function Reminders(): React.JSX.Element {
  const [items, setItems] = useState<ReminderItem[]>([])
  const [expanded, setExpanded] = useState(false)

  const [text, setText] = useState('')
  const [date, setDate] = useState(() => startOfDayLocal(new Date()))
  const [time, setTime] = useState('')
  const [repeat, setRepeat] = useState<ReminderRepeat>('NONE')
  const [submitting, setSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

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
    } catch (error) {
      console.error(error)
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

  const today = startOfDayLocal(new Date())

  return (
    <section
      aria-label="Напоминания"
      className="flex h-full w-full flex-col overflow-hidden text-left"
    >
      <header className="flex shrink-0 items-center justify-between gap-2 px-3 py-2">
        <h2 className="text-[0.7rem] font-semibold tracking-wide text-neutral-500 uppercase">
          Напоминания
        </h2>
        <div className="flex items-center gap-1.5">
          <span className="text-[0.65rem] tabular-nums text-neutral-400">{items.length}</span>
          <button
            type="button"
            aria-label={expanded ? 'Свернуть форму добавления' : 'Развернуть форму добавления'}
            title={expanded ? 'Свернуть форму' : 'Добавить напоминание'}
            onClick={() => setExpanded((value) => !value)}
            className="flex h-5 w-5 items-center justify-center rounded-md text-sm leading-none text-neutral-600 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none"
          >
            {expanded ? '−' : '+'}
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {expanded && (
          <form
            onSubmit={(event) => void handleSubmit(event)}
            className="mx-3 mt-1 mb-3 flex flex-col gap-2.5 rounded-lg border border-neutral-200 bg-neutral-50 p-2.5"
          >
            <input
              type="text"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Текст напоминания…"
              maxLength={200}
              className={fieldInputClassName}
            />

            <ReminderDatePicker value={date} minDate={today} onSelect={setDate} />

            <label className="flex flex-col gap-1">
              <span className={fieldLabelClassName}>
                Время уведомления (пусто — {window.api.reminders.defaultTime})
              </span>
              <input
                type="time"
                value={time}
                onChange={(event) => setTime(event.target.value)}
                step={60}
                className={fieldInputClassName}
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className={fieldLabelClassName}>Повторять</span>
              <select
                value={repeat}
                onChange={(event) => setRepeat(event.target.value as ReminderRepeat)}
                className={fieldInputClassName}
              >
                {REPEAT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="submit"
              disabled={!canSubmit}
              className="rounded-md bg-neutral-900 px-2 py-1.5 text-xs font-medium text-white transition-colors duration-100 hover:bg-neutral-700 focus-visible:bg-neutral-700 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40"
            >
              Добавить
            </button>
          </form>
        )}
        {items.length === 0 ? (
          <p className="px-3 py-4 text-center text-[0.65rem] leading-relaxed text-neutral-400">
            Напоминаний пока нет.
            <br />
            Нажмите «+», чтобы добавить.
          </p>
        ) : (
          <ul className="divide-y divide-neutral-100">
            {items.map((reminder) => (
              <li key={reminder.id} className="group px-3 py-2">
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 text-xs leading-snug wrap-break-word text-neutral-800">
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
                  {REPEAT_SHORT_LABELS[reminder.repeat]} · {formatNextAt(reminder.nextAt)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
