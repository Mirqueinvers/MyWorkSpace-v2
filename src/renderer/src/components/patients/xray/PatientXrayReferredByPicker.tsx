import { useEffect, useId, useMemo, useState } from 'react'

/**
 * Сколько подсказок показываем разом. Список — это врачи, которые уже направляли
 * исследования (в v1 их было 13), и задача подсказки — подставить знакомое значение,
 * а не показать справочник: лишние строки только отодвигают нужную.
 */
const MAX_SUGGESTIONS = 5

const YO = /ё/g

/**
 * Приведение к виду, по которому сравниваем подсказки: регистр и «ё»/«е» мешать не должны
 * (врач может набрать «Фл дообследование» вместо «ФЛ»). Правило то же, что у поиска
 * пациентов в src/main/patients.ts, — сравниваем по нему, не показывая нормализованное.
 */
function normalize(value: string): string {
  return value.toLocaleLowerCase('ru').replace(YO, 'е')
}

const inputClassName =
  'w-full rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-sm text-neutral-900 ' +
  'outline-none transition-colors duration-100 placeholder:text-neutral-400 focus:border-neutral-500 ' +
  'disabled:cursor-default disabled:bg-neutral-100'

interface PatientXrayReferredByPickerProps {
  /** Что в поле: значение можно набрать руками, подсказка лишь подставляет его целиком. */
  value: string
  onChange: (value: string) => void
  /** Идёт сохранение: поле ждёт ответа main. */
  disabled?: boolean
}

/**
 * Поле «Направил» с подсказками: кто уже направлял исследования раньше, — уникальные
 * значения referred_by из базы (см. listReferredBy в src/main/xray.ts).
 *
 * Список не «запоминается» отдельно: каждое заведённое исследование приносит в подсказки
 * своё значение, поэтому новое имя врача появится здесь со следующего открытия формы.
 * Отсюда же берутся врачи из v1 — «Хирург», «Терапевт», «ФЛ дообследование» и остальные.
 *
 * Подсказки — удобство, а не обязательное условие: если список не загрузился, поле работает
 * обычным текстовым вводом, и подставлять ничего не мешает.
 *
 * Разметка — по правилам роли combobox: поле объявляет список через aria-controls и
 * подсказывает активный пункт через aria-activedescendant, а сам список остаётся listbox'ом
 * без фокуса (фокус всё время в поле — так подсказку выбирают и мышью, и стрелками).
 */
export default function PatientXrayReferredByPicker({
  value,
  onChange,
  disabled = false
}: PatientXrayReferredByPickerProps): React.JSX.Element {
  const [options, setOptions] = useState<string[]>([])
  const [open, setOpen] = useState(false)
  /** Номер подсвеченной подсказки; -1 — ничего не выбрано, значение набирают руками. */
  const [activeIndex, setActiveIndex] = useState(-1)
  /** id списка подсказок: их пишет useId, чтобы у двух форм на экране id не совпали. */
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
          // Точное совпадение не подсказываем: подставлять в поле то, что в нём уже стоит, незачем.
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
    // Стрелки двигают подсказку по кругу: список короткий, и «за краем» искать нечего.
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
      // Подсказка не выбрана — Enter отправляет форму, как обычно.
      if (option === undefined) return
      // Иначе Enter подставил бы врача и заодно сохранил исследование.
      event.preventDefault()
      select(option)
      return
    }

    if (event.key === 'Escape' && isOpen) {
      // Открытые подсказки съедают Escape: он закрывает их, а не форму. Дальше событие не
      // идёт — окно слушает Escape на window и без этого закрылось бы вместе с подсказками.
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
        // Браузерное автозаполнение перебивало бы подсказки прошлыми значениями формы.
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
          // Клик по подсказке не должен уводить фокус из поля: иначе подсказки закрылись бы
          // по onBlur раньше, чем придёт клик.
          onMouseDown={(event) => event.preventDefault()}
          className={
            // Поле стоит в нижнем ряду формы, поэтому список раскрывается вверх: вниз его
            // подрезал бы нижний край окна.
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
