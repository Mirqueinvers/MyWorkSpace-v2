import { useState } from 'react'
import type { XrayStudyDto } from '@shared/ipc'
import {
  fieldValue,
  formatStudyDate,
  groupStudiesByDate,
  type XrayStudiesState,
  type XrayStudyGroup
} from '../../../lib/xray'
import PatientXrayStudyAreaModal from './PatientXrayStudyAreaModal'
import PatientXrayStudyDetailModal from './PatientXrayStudyDetailModal'

interface PatientXrayStudiesProps {
  /** What is known about the studies: the section navigator loads the state (useXrayStudies). */
  state: XrayStudiesState
  /** Retry the load — the button in the error branch. */
  onRetry: () => void
}

/**
 * List column: the header caption, the width and the cell classes. The order and the set follow the
 * study fields in the database (`XrayStudyDto`), except the service ones — `id`, `patientId` and
 * `createdAt`, which mean nothing in a patient card. There is no description column: it does not fit
 * into a row (in v1 it was up to ~1300 characters together with the conclusion), and the window
 * opened by a click on a row (PatientXrayStudyAreaModal) defines the study area without showing any
 * fields.
 *
 * The widths are set in advance (`width` goes to the table's colgroup): by default the browser
 * computes them from the content of the visible rows, and collapsing a day takes its data out of
 * that computation — and all the columns jump. «Дата» is measured in rem: a fractional width would
 * make it run over «Вид», a roomy one would leave empty space in the column. The rest are fractions
 * of the free width.
 *
 * `wrap-anywhere` — so that a long word breaks inside its column instead of widening it: widening
 * one column would shift the others in exactly the same way. «Дата» is the exception: it does not
 * wrap and keeps the column at its own width (a wrapped date would read as a broken one).
 *
 * The «Дата» column of a row is left empty: the header of the day's branch names the date, and the
 * cell holds only the tree guide (see XrayStudyRow). The other columns hold the field values as they
 * are.
 */
const COLUMNS = [
  {
    key: 'studyDate',
    label: 'Дата',
    width: 'w-[8rem]',
    className: 'pr-3 whitespace-nowrap tabular-nums'
  },
  { key: 'studyType', label: 'Вид', width: 'w-[12%]', className: 'px-3 wrap-anywhere' },
  { key: 'studyArea', label: 'Область', width: 'w-[17%]', className: 'px-3 wrap-anywhere' },
  { key: 'cassette', label: 'Кассета', width: 'w-[8%]', className: 'px-3 wrap-anywhere' },
  {
    key: 'studyCount',
    label: 'Снимков',
    width: 'w-[7%]',
    className: 'px-3 text-right tabular-nums wrap-anywhere'
  },
  {
    key: 'radiationDose',
    label: 'Доза',
    width: 'w-[8%]',
    className: 'px-3 text-right tabular-nums wrap-anywhere'
  },
  { key: 'referredBy', label: 'Направил', width: 'w-[12%]', className: 'px-3 wrap-anywhere' },
  { key: 'referralDiagnosis', label: 'Диагноз', width: 'w-[36%]', className: 'px-3 wrap-anywhere' }
] as const

/** COLUMNS keys whose values cellValue prints: «Дата» is the branch header's business. */
type ValueColumnKey = Exclude<(typeof COLUMNS)[number]['key'], 'studyDate'>

/**
 * Cell value: the number of images is printed as it is, the rest as text, an empty field as a dash.
 * The columns are described by the rows above, therefore the value is chosen by the field key and
 * not by its place in the markup. There is no date among the keys: the branch header prints it
 * (XrayStudyGroupRows).
 */
function cellValue(columnKey: ValueColumnKey, study: XrayStudyDto): string {
  switch (columnKey) {
    case 'studyCount':
      return String(study.studyCount)
    case 'studyType':
      return fieldValue(study.studyType)
    case 'studyArea':
      return fieldValue(study.studyArea)
    case 'cassette':
      return fieldValue(study.cassette)
    case 'radiationDose':
      return fieldValue(study.radiationDose)
    case 'referredBy':
      return fieldValue(study.referredBy)
    case 'referralDiagnosis':
      return fieldValue(study.referralDiagnosis)
  }
}

/** Tree branch guide: '├' — not the last row of the date, '└' — the last one. */
type BranchGuide = '├' | '└'

/**
 * List row: the whole row is clickable — it is the only way into the study area window
 * (PatientXrayStudyAreaModal).
 * The focus is shown by a ring: the keyboard reaches the row with Tab and opens it with Enter.
 *
 * The date is not printed in the row: the branch header has named it, and the place of the date is
 * taken by the tree guide — that is how the rows of one date read as one branch.
 */
const rowClassName =
  'cursor-pointer border-b border-neutral-100 align-top outline-none transition-colors ' +
  'duration-100 last:border-b-0 hover:bg-neutral-50 focus-visible:bg-neutral-50 ' +
  'focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-300'

interface XrayStudyRowProps {
  study: XrayStudyDto
  /** Where a click on the row goes: the study area window (PatientXrayStudyAreaModal). */
  onOpen: (study: XrayStudyDto) => void
  /** Branch guide: '├' — not the last row of the day, '└' — the last one. */
  branch: BranchGuide
}

function XrayStudyRow({ study, onOpen, branch }: XrayStudyRowProps): React.JSX.Element {
  const open = (): void => onOpen(study)

  return (
    <tr
      tabIndex={0}
      onClick={open}
      onKeyDown={(event) => {
        // Enter and Space, as on a button: the row is the only thing to press here.
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        open()
      }}
      className={rowClassName}
    >
      {COLUMNS.map((column) => (
        <td key={column.key} className={`py-2 text-neutral-700 ${column.className}`}>
          {column.key === 'studyDate' ? (
            // The guide is a tree glyph rather than data: there is nothing to read in it, the
            // header has named the date.
            <span aria-hidden="true" className="pl-3 text-neutral-300">
              {branch}
            </span>
          ) : (
            cellValue(column.key, study)
          )}
        </td>
      ))}
    </tr>
  )
}

/**
 * Branch arrow: pointing right when collapsed, down when expanded. The trick is the same as in the
 * reminder drop-downs (ReminderRepeatPicker, ReminderTimePicker) — the chevron turns, only by 90°
 * instead of 180°.
 */
function BranchChevron({ expanded }: { expanded: boolean }): React.JSX.Element {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`h-3.5 w-3.5 shrink-0 text-neutral-400 transition-transform duration-150 ${
        expanded ? 'rotate-90' : ''
      }`}
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  )
}

interface XrayStudyGroupRowsProps {
  group: XrayStudyGroup
  /** Where a click on a branch row goes: the study area window (PatientXrayStudyAreaModal). */
  onOpen: (study: XrayStudyDto) => void
}

/**
 * Tree branch — the studies of one date: a header with the date and the rows under it. Every day
 * gets a branch, a day with a single study included: the list then looks uniform, and the row of a
 * single day does not stand out of the tree.
 *
 * The header is a button (aria-expanded): it collapses and expands the content, while the date
 * stays in sight even for a collapsed branch — it shows what that branch hides. The rows of a
 * branch open the study area window just like any other rows of the list.
 */
function XrayStudyGroupRows({ group, onOpen }: XrayStudyGroupRowsProps): React.JSX.Element {
  // The branch is expanded from the start: a collapsed one hides the data behind an extra click,
  // and it is collapsed when the list has to go back to its former look — as in a file tree.
  const [expanded, setExpanded] = useState(true)
  const lastIndex = group.studies.length - 1
  const toggle = (): void => setExpanded((value) => !value)

  return (
    <>
      {/* Date row: a click beside the date collapses it too, hence the pointer cursor on the whole
          row and not only on the button. */}
      <tr className="cursor-pointer border-b border-neutral-100 bg-neutral-50">
        {/* The date stands in its own «Дата» column, as in the former flat list: across the whole
            width of the row it would run over the neighbouring columns — the branch header lies on
            the same grid as the «Дата · Вид · …» rows. */}
        <td className="pr-3 whitespace-nowrap tabular-nums">
          <button
            type="button"
            aria-expanded={expanded}
            title={expanded ? 'Свернуть исследования даты' : 'Развернуть исследования даты'}
            onClick={toggle}
            className={
              'flex w-full items-center gap-2 rounded-md text-left text-sm font-medium ' +
              'text-neutral-800 outline-none transition-colors duration-100 hover:text-sky-800 ' +
              'focus-visible:ring-2 focus-visible:ring-sky-300'
            }
          >
            <BranchChevron expanded={expanded} />
            <span>{fieldValue(formatStudyDate(group.studyDate))}</span>
          </button>
        </td>
        {/* The remaining columns are one empty cell: without it the date would fall out of the
            table grid. A click on it collapses the branch like a click on the date, while the
            keyboard is served by the button. */}
        <td colSpan={COLUMNS.length - 1} onClick={toggle} />
      </tr>

      {expanded &&
        group.studies.map((study, index) => (
          <XrayStudyRow
            key={study.id}
            study={study}
            onOpen={onOpen}
            branch={index === lastIndex ? '└' : '├'}
          />
        ))}
    </>
  )
}

/**
 * «Рентген» tab of the patient card: the studies from the xray_studies table, the freshest on top.
 *
 * The rows come in two ways: by the one-shot import from v1 (`npm run db:import`) and by the «Новое
 * исследование» form — a button in the section navigator (PatientTabs) — therefore the panel itself
 * only shows the data while the navigator creates it. An empty table and an empty list of the
 * patient are different cases, and their hints differ: which one it is, the count from main tells
 * (0 — nothing has been imported yet).
 *
 * The state of the section comes ready-made: the section navigator loads it (useXrayStudies in
 * lib/xray.ts) — the study counter stands next to the «Рентген» tab, and the data is needed before
 * it is opened. What is left here is the display: the three states are drawn differently, while
 * «Повторить» and the silent refresh of the list after a study is added are lifted up as handlers
 * from the navigator.
 *
 * The list is a tree by date: every day is gathered into a branch with a date header
 * (XrayStudyGroupRows), a day with several studies and a day with one alike: the list then looks
 * uniform, and the row of a single study does not fall out of the tree. The branches are built by
 * groupStudiesByDate (lib/xray.ts), the row is drawn by XrayStudyRow; any row opens the study area
 * window, while the branch header only collapses the branch.
 *
 * Both windows of the flow live here rather than in the rows: a row only reports that it was opened.
 * The area window (PatientXrayStudyAreaModal) is followed by the window of the chosen projection
 * (PatientXrayStudyDetailModal), and the first is closed before the second opens — the steps are
 * never stacked.
 */
export default function PatientXrayStudies({
  state,
  onRetry
}: PatientXrayStudiesProps): React.JSX.Element {
  /** Whether the study area window is open (PatientXrayStudyAreaModal). */
  const [areaModalOpen, setAreaModalOpen] = useState(false)
  /**
   * The projection chosen in the area window together with its area: the detail window
   * (PatientXrayStudyDetailModal) is open for it; null while that window is closed.
   */
  const [studyDetail, setStudyDetail] = useState<{ area: string; label: string } | null>(null)

  /**
   * A projection was chosen: the area window is closed for good — a step is always replaced by the
   * next one, never stacked on it — and the window of the projection takes its place.
   */
  const selectSubOption = (area: string, label: string): void => {
    setAreaModalOpen(false)
    setStudyDetail({ area, label })
  }

  if (state.status === 'error') {
    return (
      <div className="flex flex-col items-start gap-2">
        <p className="text-sm leading-relaxed text-red-600">
          Не удалось загрузить исследования. Попробуйте ещё раз.
        </p>
        <button
          type="button"
          onClick={onRetry}
          className={
            'rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium ' +
            'text-neutral-700 outline-none transition-colors duration-100 hover:bg-neutral-100 ' +
            'focus-visible:ring-2 focus-visible:ring-sky-300'
          }
        >
          Повторить
        </button>
      </div>
    )
  }

  if (state.status === 'loading') {
    return <p className="text-sm leading-relaxed text-neutral-400">Загрузка исследований…</p>
  }

  const { items, total } = state

  if (items.length === 0) {
    // Nothing has been imported yet — the whole table is empty, not the list of the patient: without
    // this hint an empty section would read as «this patient has no images».
    if (total === 0) {
      return (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
          <p className="text-xs leading-relaxed text-amber-800">
            Исследований нет ни у одного пациента: данные из v1 ещё не перенесены. Перенос выполняет
            команда <span className="font-mono">npm run db:import</span>.
          </p>
        </div>
      )
    }

    return (
      <p className="text-sm leading-relaxed text-neutral-500">
        По этому пациенту рентгенологических исследований нет.
      </p>
    )
  }

  // A tree by date: the rows of one day become one branch. The order does not change —
  // groupStudiesByDate keeps the one in which the studies came from main (the freshest on top).
  const groups = groupStudiesByDate(items)

  return (
    <>
      {/* The study count is shown by the badge next to the «Рентген» tab (PatientTabs): a row with
          a counter inside the section would duplicate it and eat the space above the table. */}
      <table className="w-full border-collapse text-left text-sm">
        {/* The column widths come from the colgroup: that way they depend only on the width of the
            section window and not on which rows are visible right now (otherwise the columns would
            jump when a day is collapsed). */}
        <colgroup>
          {COLUMNS.map((column) => (
            <col key={column.key} className={column.width} />
          ))}
        </colgroup>
        {/* The header is pinned: what scrolls is the content inside the section window, not the
            window itself, and the top edge of the scroll area runs exactly along the header row —
            therefore the header stays in place while scrolling and the rows go under it. bg-white —
            otherwise the rows would show through the header. */}
        <thead className="sticky top-0 z-10 bg-white text-xs font-medium text-neutral-400">
          <tr className="border-b border-neutral-200">
            {/* The columns are the study fields that lie in the database. */}
            {COLUMNS.map((column) => (
              <th key={column.key} scope="col" className={`pb-1.5 font-medium ${column.className}`}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {groups.map((group) => {
            // The key is the date together with the patient: the section panel is not recreated
            // when another patient is picked, and without patientId a collapsed branch would «move
            // over» to a patient with studies of the same date.
            const groupKey = `${group.studies[0].patientId}:${group.studyDate}`

            // Every day gets a branch — a day with a single study included: the list looks uniform,
            // and the row of a single day does not fall out of the tree.
            return (
              <XrayStudyGroupRows
                key={groupKey}
                group={group}
                // The window does not need the row's study: it defines the area by buttons.
                onOpen={() => setAreaModalOpen(true)}
              />
            )
          })}
        </tbody>
      </table>

      {/* The study area window, over the patient card: a search field and two columns of buttons.
          The window does not get the study: it shows no fields of its own, the area is chosen by
          buttons. */}
      {areaModalOpen && (
        <PatientXrayStudyAreaModal
          onClose={() => setAreaModalOpen(false)}
          onSubOptionSelect={selectSubOption}
        />
      )}

      {/* The window of the chosen projection: it takes the place of the area window instead of
          standing on top of it — the area window is already closed by then. Escape and «✕» close it
          (the backdrop does not), and that is where the choice ends: nothing opens back. */}
      {studyDetail !== null && (
        <PatientXrayStudyDetailModal
          areaLabel={studyDetail.area}
          subOptionLabel={studyDetail.label}
          onClose={() => setStudyDetail(null)}
        />
      )}
    </>
  )
}
