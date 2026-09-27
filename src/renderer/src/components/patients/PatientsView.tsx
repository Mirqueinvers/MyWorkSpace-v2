import { useCallback, useEffect, useRef, useState } from 'react'
import type { PatientDto, PatientSearchResult } from '@shared/ipc'
import PatientCard from './PatientCard'
import PatientFormModal from './PatientFormModal'
import Toast from '../ui/Toast'
import { useToast } from '../../lib/toast'

function fullName(patient: PatientDto): string {
  return [patient.lastName, patient.firstName, patient.patronymic].filter(Boolean).join(' ')
}

/** Кнопка добавления пациента: та же, что «Сохранить» в форме, — действия равнозначные. */
const addButtonClassName =
  'rounded-md bg-sky-700 px-3 py-1.5 text-sm font-medium text-white outline-none transition-colors ' +
  'duration-100 hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300'

function SearchIcon(): React.JSX.Element {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4 shrink-0 text-neutral-400"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.6-3.6" />
    </svg>
  )
}

export default function PatientsView(): React.JSX.Element {
  const [query, setQuery] = useState('')
  const [result, setResult] = useState<PatientSearchResult | null>(null)
  const [isSearching, setIsSearching] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedPatient, setSelectedPatient] = useState<PatientDto | null>(null)
  const [patientCount, setPatientCount] = useState<number | null>(null)
  /** Открыта форма нового пациента (кнопка «Добавить пациента»). */
  const [isAdding, setIsAdding] = useState(false)
  /** Номер последнего запущенного поиска: ответы могут прийти не в том порядке. */
  const requestIdRef = useRef(0)
  /**
   * Плашка «Пациент удалён». Живёт здесь, а не в карточке: удаление закрывает карточку,
   * и её собственный Toast исчез бы с экрана раньше, чем пользователь его увидел.
   */
  const { toast, showToast } = useToast()

  // Пустая база (данные из v1 ещё не перенесены) — предупреждаем сразу,
  // не дожидаясь пустой выдачи поиска, которая выглядит как «ничего не найдено».
  useEffect(() => {
    let cancelled = false

    void window.api.patients
      .count()
      .then((value) => {
        if (!cancelled) setPatientCount(value)
      })
      .catch((cause) => {
        console.error('[patients] не удалось получить число пациентов:', cause)
        if (!cancelled) setPatientCount(null)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const runSearch = useCallback(async (): Promise<void> => {
    const value = query.trim()
    if (!value) {
      requestIdRef.current += 1
      setResult(null)
      setError(null)
      return
    }

    // Два быстрых запроса подряд: применяем ответ только последнего из них.
    const requestId = (requestIdRef.current += 1)
    setIsSearching(true)
    setError(null)
    try {
      const response = await window.api.patients.search(value)
      if (requestId !== requestIdRef.current) return
      setResult(response)
    } catch (cause) {
      if (requestId !== requestIdRef.current) return
      console.error('[patients] поиск не удался:', cause)
      setError('Не удалось выполнить поиск. Попробуйте ещё раз.')
      setResult(null)
    } finally {
      if (requestId === requestIdRef.current) setIsSearching(false)
    }
  }, [query])

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    void runSearch()
  }

  // Правки карточки применяем и к открытой карте, и к выдаче поиска: вернувшись
  // «назад», пользователь видит обновлённую строку без повторного запроса.
  const handlePatientUpdated = useCallback((updated: PatientDto): void => {
    setSelectedPatient(updated)
    setResult((current) =>
      current === null
        ? current
        : {
            ...current,
            items: current.items.map((item) => (item.id === updated.id ? updated : item))
          }
    )
  }, [])

  // Добавленного пациента показываем в выдаче и сразу открываем его карточку: вернувшись
  // «назад», пользователь видит новую строку и предложение добавить её не появляется снова.
  const handlePatientAdded = useCallback((created: PatientDto): void => {
    setIsAdding(false)
    setResult((current) =>
      current === null
        ? { total: 1, items: [created] }
        : { total: current.total + 1, items: [created, ...current.items] }
    )
    // Раньше база была пуста — после первого пациента баннер про импорт из v1 не нужен.
    setPatientCount((current) => (current === null ? null : current + 1))
    setSelectedPatient(created)
  }, [])

  // Пациента удалили: убираем его строку из выдачи, возвращаемся к поиску и показываем
  // плашку. Счётчик уменьшаем — по нему решается, показывать ли баннер о пустой базе.
  const handlePatientDeleted = useCallback(
    (id: number): void => {
      setResult((current) =>
        current === null
          ? current
          : {
              total: Math.max(0, current.total - 1),
              items: current.items.filter((item) => item.id !== id)
            }
      )
      setPatientCount((current) => (current === null ? null : Math.max(0, current - 1)))
      setSelectedPatient(null)
      showToast({ tone: 'success', text: 'Пациент удалён' })
    },
    [showToast]
  )

  const hasSearched = result !== null || error !== null

  let results: React.JSX.Element | null = null
  if (error !== null) {
    results = <p className="text-sm text-red-600">{error}</p>
  } else if (result !== null && result.total === 0) {
    // Пациента нет в базе — скорее всего он ещё не заведён, и добавить его можно прямо
    // отсюда, не уходя из поиска.
    results = (
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm text-neutral-500">Ничего не найдено.</p>
        <button type="button" onClick={() => setIsAdding(true)} className={addButtonClassName}>
          Добавить пациента
        </button>
      </div>
    )
  } else if (result !== null) {
    results = (
      <>
        <div className="flex shrink-0 items-baseline justify-between gap-3 pb-2">
          <p className="text-xs text-neutral-500">
            {isSearching ? 'Поиск…' : `Найдено: ${result.total}`}
          </p>
          {result.total > result.items.length && (
            <p className="text-xs text-neutral-400">показаны первые {result.items.length}</p>
          )}
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto">
          {result.items.map((patient) => (
            <li key={patient.id} className="p-2.5 border-b border-neutral-100 last:border-b-0">
              <button
                type="button"
                onClick={() => setSelectedPatient(patient)}
                className={
                  '-mx-2 flex w-full flex-col gap-0.5 rounded-md px-2 py-2.5 text-left outline-none ' +
                  'transition-colors duration-100 hover:bg-neutral-100 focus-visible:bg-neutral-100 ' +
                  'focus-visible:ring-2 focus-visible:ring-sky-300'
                }
              >
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-medium">{fullName(patient)}</span>
                  <span className="shrink-0 text-xs tabular-nums text-neutral-500">
                    {patient.birthDate}
                  </span>
                </span>
                {patient.address && (
                  <span className="text-xs text-neutral-500">{patient.address}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </>
    )
  }

  if (selectedPatient !== null) {
    return (
      <PatientCard
        patient={selectedPatient}
        onBack={() => setSelectedPatient(null)}
        onUpdated={handlePatientUpdated}
        onDeleted={handlePatientDeleted}
      />
    )
  }

  return (
    // Поиск закреплён сверху (отступ ~3 см), прокручивается только выдача под ним.
    <div className="flex h-full w-full max-w-2xl flex-col pt-28">
      <div className="shrink-0">
        <form role="search" onSubmit={handleSubmit}>
          <div
            className={
              'flex h-12 items-center gap-2 rounded-full border border-neutral-300 bg-white ' +
              'pl-4 pr-2 shadow-sm transition-shadow duration-100 hover:shadow-md ' +
              'focus-within:border-transparent focus-within:shadow-md focus-within:ring-2 ' +
              'focus-within:ring-sky-300'
            }
          >
            <SearchIcon />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Поиск"
              aria-label="Поиск пациентов"
              autoFocus
              className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-neutral-400"
            />
            <button
              type="submit"
              disabled={isSearching}
              className={
                'shrink-0 rounded-full bg-sky-700 px-4 py-1.5 text-sm font-medium text-white ' +
                'outline-none transition-colors duration-100 hover:bg-sky-800 ' +
                'focus-visible:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
                'disabled:cursor-default disabled:bg-neutral-300'
              }
            >
              Найти
            </button>
          </div>
        </form>
      </div>

      {patientCount === 0 && (
        <div className="mt-4 flex shrink-0 flex-col items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
          <p className="text-xs leading-relaxed text-amber-800">
            База пациентов пуста: данные из v1 ещё не перенесены. Импорт выполняется командой{' '}
            <span className="font-mono">npm run db:import</span>.
          </p>
          {/* Пока база пуста, пациента можно завести и не дожидаясь переноса из v1. */}
          <button type="button" onClick={() => setIsAdding(true)} className={addButtonClassName}>
            Добавить пациента
          </button>
        </div>
      )}

      {hasSearched && <div className="mt-5 flex min-h-0 flex-1 flex-col">{results}</div>}

      {/* Форма нового пациента — то же окно, что правит карточку, только в режиме создания. */}
      {isAdding && (
        <PatientFormModal
          mode="create"
          onClose={() => setIsAdding(false)}
          onSaved={handlePatientAdded}
        />
      )}

      {/* Плашка рендерится порталом в body — здесь только точка её монтирования: удаление
          возвращает на этот экран, поэтому плашка «Пациент удалён» живёт здесь. */}
      <Toast toast={toast} />
    </div>
  )
}
