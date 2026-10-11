import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

interface PatientXrayStudyAreaModalProps {
  /** Закрыть окно: Escape, клик по фону и «✕». */
  onClose: () => void
}

/**
 * Кнопки-области: области исследования, из которых окно даёт выбрать, — пока заглушки. Окно
 * задаёт форму выбора (два столбца под полем поиска), а сами области появятся вместе с
 * наполнением раздела. Подписи уникальны, поэтому ключ кнопки — она сама, и по подписи же идёт
 * поиск.
 */
const STUDY_AREA_PLACEHOLDERS = [
  'Универсальный',
  'Коленных суставов',
  'Тазобедренных суставов',
  'Кистей',
  'Стоп',
  'Поясничный отдел позвоночника',
  'Грудной отдел позвоночника',
  'Грудопоясничный отдел позвоночника',
  'Шейный отдел позвоночника',
  'Голеностопных суставов',
  'Плечевых суставов',
  'Пяточных костей',
  'Плоскостопие',
  'Придаточных пазух носа',
  'Органов грудной клетки',
  'Луче-запястных суставов',
  'Грудной клетки',
  'Костей носа',
  'Черепа',
  'Брюшная полость'
] as const

/**
 * Отбор областей по строке поиска: пустой запрос оставляет весь список, иначе — области, в
 * подписи которых встретилась строка. Сравнение без учёта регистра, а для кириллицы — через
 * `toLocaleLowerCase('ru')`, как в остальном приложении: регистр кириллицы зависит от локали.
 * Регистр запроса при этом не важен, а пробелы по краям отбрасываются: их набирают случайно.
 */
function filterStudyAreas(query: string): readonly string[] {
  const needle = query.trim().toLocaleLowerCase('ru')
  if (needle.length === 0) return STUDY_AREA_PLACEHOLDERS

  return STUDY_AREA_PLACEHOLDERS.filter((label) => label.toLocaleLowerCase('ru').includes(needle))
}

/** Поле поиска — то же, что поля формы нового исследования (PatientXrayStudyFormModal). */
const searchInputClassName =
  'w-full rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-sm text-neutral-900 ' +
  'outline-none transition-colors duration-100 placeholder:text-neutral-400 focus:border-neutral-500'

/**
 * Кнопка области: рамка и hover — как у второстепенных кнопок приложения («Повторить» в
 * PatientXrayStudies), подпись по центру: кнопки лежат сеткой в два столбца, и подпись
 * выравнивается по своей колонке, а не по общему левому краю окна.
 */
const areaButtonClassName =
  'flex items-center justify-center rounded-md border border-neutral-300 px-3 py-2 text-center ' +
  'text-sm font-medium text-neutral-700 outline-none transition-colors duration-100 ' +
  'hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

/**
 * Окно области исследования: оно определяет область — поиск сверху, кнопки-области под ним.
 * Своих данных окно не показывает и ничего не хранит: выбор ещё не наполнен, а полей
 * исследования в окне нет — они все есть в строке списка, из которой окно и открывается.
 *
 * Открывается кликом по строке списка (PatientXrayStudies) поверх карточки пациента, а самого
 * исследования не получает: заголовка у окна нет, потому что называть его нечем — единственным
 * его содержимым были поля исследования. Кнопки пока стоят заглушками и ничего не делают: окно
 * задаёт форму будущего выбора (две колонки под полем поиска и место самого поиска), а подписи
 * кнопок — названия областей — появятся вместе с наполнением раздела.
 *
 * Правок исследования в v2 нет: строка — запись о выполненном снимке, и заводится она формой
 * «Новое исследование» (PatientXrayStudyFormModal) в навигаторе разделов карты.
 */
export default function PatientXrayStudyAreaModal({
  onClose
}: PatientXrayStudyAreaModalProps): React.JSX.Element {
  const [query, setQuery] = useState('')

  // Escape закрывает окно — как в остальных модальных окнах приложения.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const areas = filterStudyAreas(query)

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Область исследования"
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/40 p-4"
      onClick={onClose}
    >
      {/* Высота окна задана жёстко (h-[36.25rem] — высота полного списка из двадцати кнопок в
          две колонки): поиск сокращает список, но окно от этого сжиматься не должно — иначе
          оно «прыгает» на каждый введённый символ. На низком экране высоту ограничивает
          max-h-full, и тогда прокручивается сам список. */}
      <div
        className="flex h-[36.25rem] max-h-full w-full max-w-[41.6rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Полоса нужна ради «✕»: остального содержимого у шапки нет — заголовок ушёл из окна
            вместе с полями исследования, а выход из модального окна должен стоять на месте. */}
        <header className="flex shrink-0 items-center justify-end border-b border-neutral-100 px-4 py-2.5">
          {/* Фокус достаётся полю поиска (autoFocus): в нём начинают работу с окном, поэтому
              кнопка «Закрыть» его не перехватывает. */}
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
            aria-label="Поиск области исследования"
            onChange={(event) => setQuery(event.target.value)}
            className={searchInputClassName}
          />
        </div>

        {/* Кнопки-области — сеткой в два столбца; прокручивается только эта часть: поле поиска и
            заголовок остаются на месте. no-scrollbar — как в остальных окнах приложения. */}
        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 py-3">
          {areas.length === 0 ? (
            <p className="text-sm italic text-neutral-400">Ничего не найдено.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {areas.map((label) => (
                // Областей ещё нет: кнопка заглушена подписью и ничего не делает.
                <button key={label} type="button" className={areaButtonClassName}>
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
