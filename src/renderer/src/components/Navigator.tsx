export type ViewId = 'home' | 'patients' | 'journals'

interface NavigatorProps {
  activeView: ViewId
  onSelect: (view: ViewId) => void
}

const NAV_ITEMS: ReadonlyArray<{ id: ViewId; label: string }> = [
  { id: 'home', label: 'Главная' },
  { id: 'patients', label: 'Пациенты' },
  { id: 'journals', label: 'Журналы' }
]

export default function Navigator({ activeView, onSelect }: NavigatorProps): React.JSX.Element {
  return (
    <nav
      aria-label="Основные разделы"
      className="flex h-12 shrink-0 select-none items-stretch justify-center gap-2 bg-white px-3"
    >
      {NAV_ITEMS.map((item) => {
        const isActive = item.id === activeView
        return (
          <button
            key={item.id}
            type="button"
            aria-current={isActive ? 'page' : undefined}
            onClick={() => onSelect(item.id)}
            className={
              (isActive
                ? 'text-sky-700 after:absolute after:inset-x-3 after:bottom-2 after:h-0.5 after:rounded-full after:bg-sky-700 after:content-[""]'
                : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 focus-visible:bg-neutral-100') +
              ' relative flex h-full items-center px-5 text-sm font-medium outline-none transition-colors duration-100 focus-visible:ring-2 focus-visible:ring-sky-300'
            }
          >
            {item.label}
          </button>
        )
      })}
    </nav>
  )
}
