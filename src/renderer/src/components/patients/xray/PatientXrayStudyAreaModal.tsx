import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import PatientXrayStudyDetailModal from './PatientXrayStudyDetailModal'

interface PatientXrayStudyAreaModalProps {
  /** Close the modal: Escape, the backdrop and «✕». */
  onClose: () => void
}

/** The area without a second set: the study is not refined to a part of the body. */
const UNIVERSAL_AREA_LABEL = 'Универсальный'

/**
 * Area buttons: the study areas the modal offers — stubs so far. The modal defines the shape of
 * the choice (two columns under the search field), while the areas themselves come with the
 * section's content. The labels are unique, therefore a button is its own key, and the search runs
 * over the label too.
 */
const STUDY_AREA_PLACEHOLDERS = [
  UNIVERSAL_AREA_LABEL,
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

type StudyAreaLabel = (typeof STUDY_AREA_PLACEHOLDERS)[number]

/** Areas that carry a second set: all of them but «Универсальный». */
type RefinedStudyAreaLabel = Exclude<StudyAreaLabel, typeof UNIVERSAL_AREA_LABEL>

/**
 * Second set of buttons: an area's sub-options — the projections the area is taken in. The lists are
 * individual on purpose (the same area is taken in one projection or in eight), therefore the labels
 * live here, per area, and are filled in one area at a time.
 *
 * The number of buttons is not fixed: the modal draws whatever is listed. The labels are user-facing
 * and Russian, as everywhere in the UI.
 */
const STUDY_AREA_SUB_OPTIONS: Record<RefinedStudyAreaLabel, readonly string[]> = {
  'Коленных суставов': [
    'В прямой проекции',
    'В прямой и боковой проекциях',
    'Правая прямая + боковая',
    'Левая прямая + боковая'
  ],
  'Тазобедренных суставов': [
    'В прямой проекции',
    'Правый прямая + боковая',
    'Левый прямая + боковая'
  ],
  Кистей: [
    'В прямой проекции',
    'В прямой и боковой проекциях',
    'Правая прямая + боковая',
    'Левая прямая + боковая'
  ],
  Стоп: [
    'В прямой проекции',
    'В боковой проекции',
    'В прямой и боковой проекциях',
    'Правая прямая + боковая',
    'Левая прямая + боковая'
  ],
  'Поясничный отдел позвоночника': ['В прямой проекции', 'В прямой и боковой проекциях'],
  'Грудной отдел позвоночника': ['В прямой проекции', 'В прямой и боковой проекциях'],
  'Грудопоясничный отдел позвоночника': ['В прямой проекции', 'В прямой и боковой проекциях'],
  'Шейный отдел позвоночника': ['В прямой проекции', 'В прямой и боковой проекциях'],
  'Голеностопных суставов': [
    'В прямой проекции',
    'В прямой и боковой проекциях',
    'Правый прямая + боковая',
    'Левый прямая + боковая'
  ],
  'Плечевых суставов': ['В прямой проекции', 'Правый в прямой проекции', 'Левый в прямой проекции'],
  'Пяточных костей': [
    'В прямой проекции',
    'Правая в боковой проекции',
    'Левая в боковой проекции',
    'Правая в прямой проекции',
    'Левая в прямой проекции',
    'В прямой и боковой проекциях',
    'Правая прямая + боковая',
    'Левая прямая + боковая'
  ],
  Плоскостопие: ['В боковой проекции'],
  'Придаточных пазух носа': ['В прямой проекции'],
  'Органов грудной клетки': ['В прямой проекции', 'В прямой и боковой проекциях'],
  'Луче-запястных суставов': [
    'В прямой проекции',
    'В прямой и боковой проекциях',
    'Правая прямая + боковая',
    'Левая прямая + боковая'
  ],
  'Грудной клетки': ['В прямой проекции', 'Правая прямая', 'Левая прямая'],
  'Костей носа': ['В прямой проекции', 'В боковой проекции'],
  Черепа: [
    'В прямой проекции',
    'В прямой и левой боковой проекциях',
    'В прямой и правой боковой проекциях',
    'В боковой проекции'
  ],
  'Брюшная полость': ['В прямой проекции']
}

/**
 * Second set of an area: its buttons, or an empty list for «Универсальный» — that study has
 * nothing to refine, therefore a click on it does not open a set either and the list of areas stays
 * on screen.
 */
function subOptionsFor(area: StudyAreaLabel): readonly string[] {
  return area === UNIVERSAL_AREA_LABEL ? [] : STUDY_AREA_SUB_OPTIONS[area]
}

/**
 * Filtering the areas by the search string: an empty query keeps the whole list, otherwise only the
 * areas whose label contains the string. The comparison ignores case and uses
 * `toLocaleLowerCase('ru')` for Cyrillic, as everywhere else in the app: Cyrillic case folding is
 * locale dependent. The case of the query does not matter, and the surrounding spaces are dropped —
 * they get typed by accident.
 */
function filterStudyAreas(query: string): readonly StudyAreaLabel[] {
  const needle = query.trim().toLocaleLowerCase('ru')
  if (needle.length === 0) return STUDY_AREA_PLACEHOLDERS

  return STUDY_AREA_PLACEHOLDERS.filter((label) => label.toLocaleLowerCase('ru').includes(needle))
}

/** The search field — the fields of the new-study form look the same (PatientXrayStudyFormModal). */
const searchInputClassName =
  'w-full rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-sm text-neutral-900 ' +
  'outline-none transition-colors duration-100 placeholder:text-neutral-400 focus:border-neutral-500'

/**
 * Button of a choice — an area at the first level and a sub-option at the second one, where the
 * second set takes the place of the first: the modal then looks the same at both levels, and only
 * the back button tells them apart. Frame and hover are as in the app's secondary buttons
 * («Повторить» in PatientXrayStudies), the label is centred — the buttons sit in a two-column grid,
 * so a label is aligned to its own column rather than to the modal's left edge.
 */
const choiceButtonClassName =
  'flex items-center justify-center rounded-md border border-neutral-300 px-3 py-2 text-center ' +
  'text-sm font-medium text-neutral-700 outline-none transition-colors duration-100 ' +
  'hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'

/**
 * Back button in the header: the way out of the second set and back to the areas. It carries the
 * name of the open area — the modal has no title of its own, and this is the one place where the
 * current level can be named.
 */
const backButtonClassName =
  'flex min-w-0 items-center gap-1.5 rounded-md px-1.5 py-1 text-sm text-neutral-700 ' +
  'outline-none transition-colors duration-100 hover:bg-neutral-100 hover:text-neutral-900 ' +
  'focus-visible:ring-2 focus-visible:ring-sky-300'

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

/** Arrow of the back button — the card's hand-written glyph (PatientCard), same size and stroke. */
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

/**
 * Study area modal: it defines the area — a search field on top, the buttons of one level under it.
 * The modal shows no data of its own and stores none: the choice is not filled in yet, and the study
 * fields are not here either — they all live in the list row the modal is opened from.
 *
 * Opened by a click on a list row (PatientXrayStudies) over the patient card, and it does not get
 * the study itself: the modal has no title, because there is nothing to call it after — its only
 * content used to be the study fields. The buttons do nothing yet: the modal defines the shape of
 * the choice (two columns under the search field and the place of the search itself), while the
 * study behind every button is named by the labels — the area names are still placeholders
 * (STUDY_AREA_PLACEHOLDERS), the sub-options are already filled in (STUDY_AREA_SUB_OPTIONS).
 *
 * A click on an area button opens the second set — the buttons of that area, individual for every
 * area, one button for one area and eight for another (STUDY_AREA_SUB_OPTIONS). It replaces the list
 * of areas: the sub-option is chosen after the area, the levels are never needed at once, and twenty
 * areas would otherwise push the second set out of the modal. Back to the areas: the back button (it
 * carries the open area's name and so doubles as the modal's title) and a keystroke in the search
 * field — a query is about areas, therefore it closes the second set instead of filtering it.
 * «Универсальный» has no second set — that is the study without a refined area — so a click on it
 * leaves the list in place.
 *
 * A click on a sub-option is one step further rather than a third level: it opens a window over this
 * modal (PatientXrayStudyDetailModal) with the fields of the chosen projection. That window brings
 * its own backdrop and its own «✕», so the modal behind stays on screen unchanged while it is up.
 *
 * Studies cannot be edited in v2: a row is a record of a taken image, and the new-study form
 * (PatientXrayStudyFormModal) in the card's section navigator creates it.
 */
export default function PatientXrayStudyAreaModal({
  onClose
}: PatientXrayStudyAreaModalProps): React.JSX.Element {
  const [query, setQuery] = useState('')
  /** Open area — its second set replaced the list of areas; null while the list is on screen. */
  const [activeArea, setActiveArea] = useState<StudyAreaLabel | null>(null)
  /**
   * Sub-option the detail window was opened for, together with the area it belongs to; null while
   * that window is closed.
   */
  const [selectedSubOption, setSelectedSubOption] = useState<{
    area: StudyAreaLabel
    label: string
  } | null>(null)

  // Escape closes the modal — as in the app's other modals. While the detail window is on top the
  // key belongs to it (it closes itself), so the modal stays open behind it.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && selectedSubOption === null) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, selectedSubOption])

  const areas = filterStudyAreas(query)
  const subOptions = activeArea === null ? [] : subOptionsFor(activeArea)

  /**
   * Only an area with a second set can be opened: «Универсальный» would replace the list with an
   * empty level, so a click on it is left without an answer — the universal study is taken as it is.
   */
  const selectArea = (area: StudyAreaLabel): void => {
    if (subOptionsFor(area).length === 0) return
    setActiveArea(area)
  }

  /**
   * Typing at the second level brings the areas back: the search is about areas only, so a query
   * cannot filter a set of sub-options — it closes the set and shows the matching areas.
   */
  const search = (value: string): void => {
    setQuery(value)
    setActiveArea(null)
  }

  /**
   * Buttons of the current level and nothing else: the areas until one is opened — or «Ничего не
   * найдено.», if the search matched none — and the buttons of the open area after that.
   */
  const levelContent: React.JSX.Element =
    activeArea !== null ? (
      <div className="grid grid-cols-2 gap-2">
        {subOptions.map((label, index) => (
          // A click opens the window of this sub-option (PatientXrayStudyDetailModal). The key is
          // the position — the labels are hand-written, and the same name may stand in a list twice.
          <button
            key={index}
            type="button"
            onClick={() => setSelectedSubOption({ area: activeArea, label })}
            className={choiceButtonClassName}
          >
            {label}
          </button>
        ))}
      </div>
    ) : areas.length === 0 ? (
      <p className="text-sm italic text-neutral-400">Ничего не найдено.</p>
    ) : (
      <div className="grid grid-cols-2 gap-2">
        {areas.map((label) => (
          // The label is the key: for the modal the areas are only labels, and main also compares
          // the chosen area with the list by its text.
          <button
            key={label}
            type="button"
            onClick={() => selectArea(label)}
            className={choiceButtonClassName}
          >
            {label}
          </button>
        ))}
      </div>
    )

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Область исследования"
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/40 p-4"
      onClick={onClose}
    >
      {/* The height is fixed (h-[36.25rem] — a full list of twenty buttons in two columns): the
          search shortens the list, but the modal must not shrink with it, otherwise it jumps on
          every typed character. The second level does not change the height either: the body keeps
          its size and simply has fewer buttons to show. On a short screen max-h-full caps it, and
          then the level itself scrolls. */}
      <div
        className="flex h-[36.25rem] max-h-full w-full max-w-[41.6rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* The bar holds the «✕», and the back button appears in it while the second set has
            replaced the areas: that is the only way back, and it also names the open area — the
            modal itself has no title. */}
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          {activeArea !== null && (
            <button
              type="button"
              aria-label="Назад к областям"
              title="Назад к областям"
              onClick={() => setActiveArea(null)}
              className={backButtonClassName}
            >
              <BackIcon />
              <span className="truncate">{activeArea}</span>
            </button>
          )}
          {/* Focus goes to the search field (autoFocus): the work with the modal starts there,
              therefore the «Закрыть» button does not take it over. ml-auto keeps it at the right
              edge whether or not the back button is next to it. */}
          <button
            type="button"
            aria-label="Закрыть"
            title="Закрыть"
            onClick={onClose}
            className={`ml-auto ${closeButtonClassName}`}
          >
            ✕
          </button>
        </header>

        {/* The search sits above the buttons and does not scroll together with them: it is the
            modal's only field, and the query is typed while looking at the result below. */}
        <div className="shrink-0 border-b border-neutral-100 px-4 py-3">
          <input
            type="text"
            value={query}
            autoFocus
            placeholder="Поиск"
            aria-label="Поиск области исследования"
            onChange={(event) => search(event.target.value)}
            className={searchInputClassName}
          />
        </div>

        {/* The buttons of one level — and only one: the second set stands where the areas stood.
            Only this part scrolls, the search field and the header stay in place. no-scrollbar — as
            in the app's other modals. */}
        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 py-3">{levelContent}</div>

        {/* The window of the chosen sub-option: it is not a level of this modal but a window over
            it, with its own backdrop and its own «✕» — hence a portal of its own. It sits inside
            the panel's tree so that the panel's stopPropagation shields the modal's backdrop from
            the window's clicks: the modal must stay open while the window is up. */}
        {selectedSubOption !== null && (
          <PatientXrayStudyDetailModal
            areaLabel={selectedSubOption.area}
            subOptionLabel={selectedSubOption.label}
            onClose={() => setSelectedSubOption(null)}
          />
        )}
      </div>
    </div>,
    document.body
  )
}
