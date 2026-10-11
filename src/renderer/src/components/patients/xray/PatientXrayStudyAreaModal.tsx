import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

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
 * Second set of buttons: an area's sub-options — four of them. The lists are individual on purpose
 * («1» of one area and «1» of another are different studies), therefore the labels live here per
 * area and are renamed one area at a time as the section is filled in.
 *
 * The labels are stubs («1»–«4») for now, exactly like the area names above: the modal defines the
 * shape of the choice, and the real names come with the section's content.
 */
const STUDY_AREA_SUB_OPTIONS: Record<RefinedStudyAreaLabel, readonly string[]> = {
  'Коленных суставов': ['1', '2', '3', '4'],
  'Тазобедренных суставов': ['1', '2', '3', '4'],
  Кистей: ['1', '2', '3', '4'],
  Стоп: ['1', '2', '3', '4'],
  'Поясничный отдел позвоночника': ['1', '2', '3', '4'],
  'Грудной отдел позвоночника': ['1', '2', '3', '4'],
  'Грудопоясничный отдел позвоночника': ['1', '2', '3', '4'],
  'Шейный отдел позвоночника': ['1', '2', '3', '4'],
  'Голеностопных суставов': ['1', '2', '3', '4'],
  'Плечевых суставов': ['1', '2', '3', '4'],
  'Пяточных костей': ['1', '2', '3', '4'],
  Плоскостопие: ['1', '2', '3', '4'],
  'Придаточных пазух носа': ['1', '2', '3', '4'],
  'Органов грудной клетки': ['1', '2', '3', '4'],
  'Луче-запястных суставов': ['1', '2', '3', '4'],
  'Грудной клетки': ['1', '2', '3', '4'],
  'Костей носа': ['1', '2', '3', '4'],
  Черепа: ['1', '2', '3', '4'],
  'Брюшная полость': ['1', '2', '3', '4']
}

/**
 * Second set of an area: its four buttons, or an empty list for «Универсальный» — that study has
 * nothing to refine, so a click on it leaves the modal without a set (the previous one goes away
 * together with the area it belonged to).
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
 * Button of an area: frame and hover as in the app's secondary buttons («Повторить» in
 * PatientXrayStudies), the label centred — the buttons sit in a two-column grid, so a label is
 * aligned to its own column rather than to the modal's left edge. The active area is filled with
 * sky: its second set is shown right under the list, and without the mark it is not clear whose
 * buttons those are.
 */
const areaButtonClassName = (isActive: boolean): string =>
  'flex items-center justify-center rounded-md border px-3 py-2 text-center text-sm font-medium ' +
  'outline-none transition-colors duration-100 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  (isActive
    ? 'border-sky-700 bg-sky-700 text-white'
    : 'border-neutral-300 text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900')

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

/**
 * Study area modal: it defines the area — a search field on top, area buttons under it. The modal
 * shows no data of its own and stores none: the choice is not filled in yet, and the study fields
 * are not here either — they all live in the list row the modal is opened from.
 *
 * Opened by a click on a list row (PatientXrayStudies) over the patient card, and it does not get
 * the study itself: the modal has no title, because there is nothing to call it after — its only
 * content used to be the study fields. The buttons are stubs so far and do nothing: the modal
 * defines the shape of the future choice (two columns under the search field and the place of the
 * search itself), while the button labels — the area names — come with the section's content.
 *
 * A click on an area button opens the second set — four buttons of that area, individual for every
 * area and stubs as well (STUDY_AREA_SUB_OPTIONS). It stands in a strip under the list: both levels
 * are visible at once, and the neighbouring areas stay in sight while their sub-option is chosen.
 * «Универсальный» has no second set — that is the study without a refined area, and a click on it
 * leaves the strip empty. The clicked area stays marked, which is what tells whose buttons those
 * are, and the previous set goes away with the click.
 *
 * Studies cannot be edited in v2: a row is a record of a taken image, and the new-study form
 * (PatientXrayStudyFormModal) in the card's section navigator creates it.
 */
export default function PatientXrayStudyAreaModal({
  onClose
}: PatientXrayStudyAreaModalProps): React.JSX.Element {
  const [query, setQuery] = useState('')
  /** Clicked area button — whose second set is on screen; null while nothing is clicked yet. */
  const [activeArea, setActiveArea] = useState<StudyAreaLabel | null>(null)

  // Escape closes the modal — as in the app's other modals.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const areas = filterStudyAreas(query)
  const subOptions = activeArea === null ? [] : subOptionsFor(activeArea)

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
          every typed character. The strip of the second set appears outside the scrolling part and
          takes its height from the list, so the modal does not change its size either. On a short
          screen max-h-full caps it, and then the list itself scrolls. */}
      <div
        className="flex h-[36.25rem] max-h-full w-full max-w-[41.6rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* The bar exists for the «✕»: the header has nothing else — the title left the modal
            together with the study fields, while the way out of a modal has to stay in place. */}
        <header className="flex shrink-0 items-center justify-end border-b border-neutral-100 px-4 py-2.5">
          {/* Focus goes to the search field (autoFocus): the work with the modal starts there,
              therefore the «Закрыть» button does not take it over. */}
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

        {/* The search sits above the buttons and does not scroll together with them: it is the
            modal's only field, and the query is typed while looking at the result below. */}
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

        {/* Area buttons — a two-column grid. Only this part scrolls: the search field and the
            header stay in place. no-scrollbar — as in the app's other modals. */}
        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 py-3">
          {areas.length === 0 ? (
            <p className="text-sm italic text-neutral-400">Ничего не найдено.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {areas.map((label) => (
                // The label is the key: for the modal the areas are only labels, and main also
                // compares the chosen area with the list by its text.
                <button
                  key={label}
                  type="button"
                  aria-pressed={label === activeArea}
                  onClick={() => setActiveArea(label)}
                  className={areaButtonClassName(label === activeArea)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* The second set — four buttons of the clicked area — is a strip of its own under the
            list, outside the scrolling part: the list is twenty buttons high, exactly as tall as
            the modal, so inside it the strip would always land below the fold and a click on the
            bottom area would look like it did nothing. The strip takes its height from the list
            (min-h-0 flex-1 above), therefore the modal itself neither grows nor jumps. It belongs
            to the clicked button and not to the visible list, so filtering the list keeps it. */}
        {subOptions.length > 0 && (
          <div className="grid shrink-0 grid-cols-4 gap-2 border-t border-neutral-100 px-4 py-3">
            {subOptions.map((label, index) => (
              // The sub-options are stubs as well: a button carries its label and does nothing.
              // The key is the position: the labels are placeholders that will be rewritten by
              // hand, and hand-written names may repeat.
              <button key={index} type="button" className={areaButtonClassName(false)}>
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>,
    document.body
  )
}
