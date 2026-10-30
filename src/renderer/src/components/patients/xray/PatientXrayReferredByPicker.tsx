import { useEffect, useId, useMemo, useState } from 'react'

const MAX_SUGGESTIONS = 5

const YO = /ё/g

function normalize(value: string): string {
  return value.toLocaleLowerCase('ru').replace(YO, 'е')
}

const inputClassName =
  'w-full rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-sm text-neutral-900 ' +
  'outline-none transition-colors duration-100 placeholder:text-neutral-400 focus:border-neutral-500 ' +
  'disabled:cursor-default disabled:bg-neutral-100'

interface PatientXrayReferredByPickerProps {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}

export default function PatientXrayReferredByPicker({
  value,
  onChange,
  disabled = false
}: PatientXrayReferredByPickerProps): React.JSX.Element {
  const [options, setOptions] = useState<string[]>([])
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const listId = useId()

  useEffect(() => {
    let cancelled = false

    void window.api.xray
      .referredBy()
      .then((values) => {
        if (!cancelled) setOptions(values)
      })
      .catch((cause) => {
        console.error('[xray] не удалось прочитать список направивших:', cause)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const query = normalize(value.trim())
  const suggestions = useMemo(
    () =>
      options
        .filter((option) => {
          const candidate = normalize(option)
          return candidate !== query && (query.length === 0 || candidate.includes(query))
        })
        .slice(0, MAX_SUGGESTIONS),
    [options, query]
  )
  const isOpen = open && suggestions.length > 0

  const close = (): void => {
    setOpen(false)
    setActiveIndex(-1)
  }

  const select = (option: string): void => {
    onChange(option)
    close()
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (suggestions.length === 0) return
      event.preventDefault()
      setOpen(true)
      setActiveIndex((current) => {
        const next = current + (event.key === 'ArrowDown' ? 1 : -1)
        if (next < 0) return suggestions.length - 1
        if (next >= suggestions.length) return 0
        return next
      })
      return
    }

    if (event.key === 'Enter') {
      const option = activeIndex >= 0 ? suggestions[activeIndex] : undefined
      if (option === undefined) return
      event.preventDefault()
      select(option)
      return
    }

    if (event.key === 'Escape' && isOpen) {
      event.stopPropagation()
      close()
    }
  }

  return (
    <div className="relative">
      <input
        type="text"
        role="combobox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listId : undefined}
        aria-autocomplete="list"
        aria-activedescendant={isOpen && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
        autoComplete="off"
        spellCheck={false}
        value={value}
        disabled={disabled}
        placeholder="например, Терапевт"
        onChange={(event) => {
          onChange(event.target.value)
          setOpen(true)
          setActiveIndex(-1)
        }}
        onFocus={() => setOpen(true)}
        onBlur={close}
        onKeyDown={handleKeyDown}
        className={inputClassName}
      />

      {isOpen && (
        <div
          id={listId}
          role="listbox"
          aria-label="Кто уже направлял исследования"
          onMouseDown={(event) => event.preventDefault()}
          className={
            'absolute bottom-full z-10 mb-1 w-full overflow-hidden rounded-md border ' +
            'border-neutral-200 bg-white py-1 shadow-lg shadow-neutral-900/5'
          }
        >
          {suggestions.map((option, index) => (
            <button
              key={option}
              type="button"
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => select(option)}
              className={
                'block w-full px-2.5 py-1.5 text-left text-sm outline-none transition-colors ' +
                'duration-100 ' +
                (index === activeIndex
                  ? 'bg-sky-50 text-sky-900'
                  : 'text-neutral-700 hover:bg-neutral-50')
              }
            >
              {option}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
