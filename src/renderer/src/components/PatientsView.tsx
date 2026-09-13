import { useCallback, useState } from 'react'

interface PatientItem {
  id: number
  lastName: string
  firstName: string
  patronymic: string
  /** Дата рождения в формате ДД.ММ.ГГГГ. */
  birthDate: string
  address: string
}

interface PatientSearchResult {
  /** Всего совпадений, может быть больше, чем в items. */
  total: number
  items: PatientItem[]
}

function fullName(patient: PatientItem): string {
  return [patient.lastName, patient.firstName, patient.patronymic].filter(Boolean).join(' ')
}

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

  const runSearch = useCallback(async (): Promise<void> => {
    const value = query.trim()
    if (!value) {
      setResult(null)
      setError(null)
      return
    }

    setIsSearching(true)
    setError(null)
    try {
      setResult(await window.api.patients.search(value))
    } catch (cause) {
      console.error('[patients] поиск не удался:', cause)
      setError('Не удалось выполнить поиск. Попробуйте ещё раз.')
      setResult(null)
    } finally {
      setIsSearching(false)
    }
  }, [query])

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    void runSearch()
  }

  const hasSearched = result !== null || error !== null

  let results: React.JSX.Element | null = null
  if (error !== null) {
    results = <p className="text-sm text-red-600">{error}</p>
  } else if (result !== null && result.total === 0) {
    results = <p className="text-sm text-neutral-500">Ничего не найдено.</p>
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
            <li key={patient.id} className="border-b border-neutral-100 py-2.5 last:border-b-0">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm font-medium">{fullName(patient)}</span>
                <span className="shrink-0 text-xs tabular-nums text-neutral-500">
                  {patient.birthDate}
                </span>
              </div>
              {patient.address && (
                <p className="mt-0.5 text-xs text-neutral-500">{patient.address}</p>
              )}
            </li>
          ))}
        </ul>
      </>
    )
  }

  return (
    <div
      className={'flex h-full w-full max-w-2xl flex-col' + (hasSearched ? '' : ' justify-center')}
    >
      <div className="shrink-0">
        <h1 className="text-2xl font-semibold tracking-tight">Пациенты</h1>

        <form className="mt-4" role="search" onSubmit={handleSubmit}>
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
              placeholder="Фамилия, имя, отчество или дата рождения"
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
                'focus-visible:ring-2 focus-visible:ring-sky-300 ' +
                'disabled:cursor-default disabled:bg-neutral-300'
              }
            >
              Найти
            </button>
          </div>
        </form>
      </div>

      {hasSearched && <div className="mt-5 flex min-h-0 flex-1 flex-col">{results}</div>}
    </div>
  )
}
