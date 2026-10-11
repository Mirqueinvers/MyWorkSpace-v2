import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { XrayStudyDto } from '@shared/ipc'
import { formatStudyDate } from '../../lib/xray'

interface PatientXrayStudyModalProps {
  /** Исследование, открытое кликом в списке. */
  study: XrayStudyDto
  onClose: () => void
}

/**
 * Кнопки окна исследования. Пока это заглушки: окно задаёт форму списка действий по
 * исследованию — два столбца под полем поиска, — а сами действия появятся вместе с наполнением
 * раздела. Подписи уникальны, поэтому ключ кнопки — она сама, и по подписи же идёт поиск.
 */
const STUDY_ACTIONS = [
  'Кнопка 1',
  'Кнопка 2',
  'Кнопка 3',
  'Кнопка 4',
  'Кнопка 5',
  'Кнопка 6',
  'Кнопка 7',
  'Кнопка 8'
] as const

/**
 * Отбор кнопок по строке поиска: пустой запрос оставляет весь список, иначе — кнопки, в подписи
 * которых встретилась строка. Сравнение без учёта регистра, а для кириллицы — через
 * `toLocaleLowerCase('ru')`, как в остальном приложении: регистр кириллицы зависит от локали.
 * Регистр запроса при этом не важен, а пробелы по краям отбрасываются: их набирают случайно.
 */
function filterStudyActions(query: string): readonly string[] {
  const needle = query.trim().toLocaleLowerCase('ru')
  if (needle.length === 0) return STUDY_ACTIONS

  return STUDY_ACTIONS.filter((label) => label.toLocaleLowerCase('ru').includes(needle))
}

/** Поле поиска — то же, что поля формы нового исследования (PatientXrayStudyFormModal). */
const searchInputClassName =
  'w-full rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-sm text-neutral-900 ' +
  'outline-none transition-colors duration-100 placeholder:text-neutral-400 focus:border-neutral-500'

/**
 * Кнопка действия: рамка и hover — как у второстепенных кнопок приложения («Повторить» в
 * PatientXrayStudies), подпись по центру: кнопки лежат сеткой в два столбца, и подпись
 * выравнивается по своей колонке, а не по общему левому краю окна.
 */
const actionButtonClassName =
  'flex items-center justify-center rounded-md border border-neutral-300 px-3 py-2 text-center ' +
  'text-sm font-medium text-neutral-700 outline-none transition-colors duration-100 ' +
  'hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

/**
 * Окно исследования: поиск по действиям и сами действия кнопками.
 *
 * Открывается кликом по строке списка (PatientXrayStudies) поверх карточки пациента. Поля
 * исследования окно не показывает — они все есть в строке списка, а сама строка открыта
 * только ради действий с исследованием. Действия пока не наполнены: кнопки стоят заглушками
 * и ничего не делают — окно задаёт только их форму (две колонки под полем поиска) и место
 * поиска. Заголовок называет исследование, к которому относятся кнопки, потому что остальных
 * его полей в окне нет.
 *
 * Правок исследования в v2 нет: строка — запись о выполненном снимке, и заводится она формой
 * «Новое исследование» (PatientXrayStudyFormModal) в навигаторе разделов карты.
 */
export default function PatientXrayStudyModal({
  study,
  onClose
}: PatientXrayStudyModalProps): React.JSX.Element {
  const [query, setQuery] = useState('')

  // Escape закрывает окно — как в остальных модальных окнах приложения.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const title = `Исследование от ${formatStudyDate(study.studyDate)}`
  const actions = filterStudyActions(query)

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/40 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-full w-full max-w-lg flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-neutral-100 px-4 py-2.5">
          <h3 className="text-xs font-semibold tracking-wide text-neutral-800">{title}</h3>
          {/* Фокус достаётся полю поиска: оно первое в порядке обхода и в нём начинают работу
              с окном, поэтому кнопка «Закрыть» его не перехватывает. */}
          <button
            type="button"
            aria-label="Закрыть"
            title="Закрыть"
            onClick={onClose}
            className={closeButtonClassName}
          >
            ✕
          </button>
        </header>

        {/* Поиск стоит над кнопками и не прокручивается вместе с ними: это единственное поле
            окна, и в нём набирают запрос, глядя на результат под ним. */}
        <div className="shrink-0 border-b border-neutral-100 px-4 py-3">
          <input
            type="text"
            value={query}
            autoFocus
            placeholder="Поиск"
            aria-label="Поиск действий"
            onChange={(event) => setQuery(event.target.value)}
            className={searchInputClassName}
          />
        </div>

        {/* Кнопки — сеткой в два столбца; прокручивается только эта часть: поле поиска и
            заголовок остаются на месте. no-scrollbar — как в остальных окнах приложения. */}
        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 py-3">
          {actions.length === 0 ? (
            <p className="text-sm italic text-neutral-400">Ничего не найдено.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {actions.map((label) => (
                // Действий ещё нет: кнопка заглушена подписью и ничего не делает.
                <button key={label} type="button" className={actionButtonClassName}>
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}
