interface PatientCardProps {
  lastName: string
  firstName: string
  patronymic: string
  birthDate: string
  address: string
  onBack: () => void
}

function BackIcon(): React.JSX.Element {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M19 12H5" />
      <path d="m12 19-7-7 7-7" />
    </svg>
  )
}

export default function PatientCard({
  lastName,
  firstName,
  patronymic,
  birthDate,
  address,
  onBack
}: PatientCardProps): React.JSX.Element {
  const name = [lastName, firstName, patronymic].filter(Boolean).join(' ')

  return (
    // Карта занимает то же место и ширину, что и поиск, — открывается вместо него.
    <div className="flex h-full w-full max-w-2xl flex-col pt-28">
      <button
        type="button"
        onClick={onBack}
        className={
          'inline-flex shrink-0 items-center gap-1.5 self-start rounded-full px-3 py-1.5 text-sm ' +
          'font-medium text-neutral-600 outline-none transition-colors duration-100 ' +
          'hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'
        }
      >
        <BackIcon />
        Назад к поиску
      </button>

      <section className="mt-4 min-h-0 flex-1 overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
        <p className="text-xs font-medium uppercase tracking-wide text-neutral-400">Карточка</p>
        <h2 className="mt-1 text-xl font-semibold tracking-tight">{name}</h2>

        <dl className="mt-5 space-y-4">
          <div>
            <dt className="text-xs text-neutral-500">Дата рождения</dt>
            <dd className="mt-0.5 text-sm tabular-nums">{birthDate}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">Адрес</dt>
            <dd className="mt-0.5 text-sm">{address || '—'}</dd>
          </div>
        </dl>
      </section>
    </div>
  )
}
