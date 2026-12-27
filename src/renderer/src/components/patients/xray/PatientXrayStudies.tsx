import { useState } from 'react'
import type { XrayStudyDto } from '@shared/ipc'
import {
  fieldValue,
  formatStudyDate,
  groupStudiesByDate,
  type XrayStudiesState,
  type XrayStudyGroup
} from './xray'
import PatientXrayStudyAreaModal from './PatientXrayStudyAreaModal'
import PatientXrayStudyDetailModal from './PatientXrayStudyDetailModal'

interface PatientXrayStudiesProps {
  state: XrayStudiesState
  onRetry: () => void
  /** The study description is saved: re-read the list so it keeps the new text. */
  onRefresh: () => void
  /** The pencil of a row: the study fields go back into the form that created them. */
  onEdit: (study: XrayStudyDto) => void
}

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
  { key: 'referralDiagnosis', label: 'Диагноз', width: 'w-[32%]', className: 'px-3 wrap-anywhere' },
  { key: 'actions', label: '', width: 'w-[3rem]', className: 'pl-1 pr-3 text-right' }
] as const

type ValueColumnKey = Exclude<(typeof COLUMNS)[number]['key'], 'studyDate' | 'actions'>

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

function EditIcon(): React.JSX.Element {
  return (
    <svg
      aria-hidden="true"
      className="h-3.5 w-3.5 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  )
}

type BranchGuide = '├' | '└'

const rowClassName =
  'cursor-pointer border-b border-neutral-100 align-top outline-none transition-colors ' +
  'duration-100 last:border-b-0 hover:bg-neutral-50 focus-visible:bg-neutral-50 ' +
  'focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-300'

interface XrayStudyRowProps {
  study: XrayStudyDto
  onOpen: (study: XrayStudyDto) => void
  onEdit: (study: XrayStudyDto) => void
  branch: BranchGuide
}

function XrayStudyRow({ study, onOpen, onEdit, branch }: XrayStudyRowProps): React.JSX.Element {
  const open = (): void => onOpen(study)

  return (
    <tr
      tabIndex={0}
      onClick={open}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        open()
      }}
      className={rowClassName}
    >
      {COLUMNS.map((column) => (
        <td key={column.key} className={`py-2 text-neutral-700 ${column.className}`}>
          {column.key === 'studyDate' ? (
            <span aria-hidden="true" className="pl-3 text-neutral-300">
              {branch}
            </span>
          ) : column.key === 'actions' ? (
            // The row itself opens the study window, so the pencil keeps its click and its keys.
            <button
              type="button"
              aria-label="Редактировать исследование"
              title="Редактировать"
              onClick={(event) => {
                event.stopPropagation()
                onEdit(study)
              }}
              onKeyDown={(event) => event.stopPropagation()}
              className={
                'inline-flex shrink-0 items-center justify-center rounded-full p-1 ' +
                'text-neutral-500 outline-none transition-colors duration-100 hover:bg-neutral-200 ' +
                'hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'
              }
            >
              <EditIcon />
            </button>
          ) : (
            cellValue(column.key, study)
          )}
        </td>
      ))}
    </tr>
  )
}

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
  onOpen: (study: XrayStudyDto) => void
  onEdit: (study: XrayStudyDto) => void
}

function XrayStudyGroupRows({ group, onOpen, onEdit }: XrayStudyGroupRowsProps): React.JSX.Element {
  const [expanded, setExpanded] = useState(true)
  const lastIndex = group.studies.length - 1
  const toggle = (): void => setExpanded((value) => !value)

  return (
    <>
      <tr className="cursor-pointer border-b border-neutral-100 bg-neutral-50">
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
        <td colSpan={COLUMNS.length - 1} onClick={toggle} />
      </tr>

      {expanded &&
        group.studies.map((study, index) => (
          <XrayStudyRow
            key={study.id}
            study={study}
            onOpen={onOpen}
            onEdit={onEdit}
            branch={index === lastIndex ? '└' : '├'}
          />
        ))}
    </>
  )
}

export default function PatientXrayStudies({
  state,
  onRetry,
  onRefresh,
  onEdit
}: PatientXrayStudiesProps): React.JSX.Element {
  const [areaModalOpen, setAreaModalOpen] = useState(false)
  const [study, setStudy] = useState<XrayStudyDto | null>(null)
  const [studyArea, setStudyArea] = useState<string | null>(null)
  // A study that already has a description opens straight away; an empty one asks the area first,
  // because the phrase panel and «Заключение» are keyed by it.
  const openStudy = (nextStudy: XrayStudyDto): void => {
    setStudy(nextStudy)
    setStudyArea(null)
    if (nextStudy.description.trim().length === 0) setAreaModalOpen(true)
  }
  const selectArea = (area: string): void => {
    setAreaModalOpen(false)
    setStudyArea(area)
  }
  const closeDetail = (): void => {
    setStudyArea(null)
    setStudy(null)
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

  const groups = groupStudiesByDate(items)

  return (
    <>
      <table className="w-full border-collapse text-left text-sm">
        <colgroup>
          {COLUMNS.map((column) => (
            <col key={column.key} className={column.width} />
          ))}
        </colgroup>
        <thead className="sticky top-0 z-10 bg-white text-xs font-medium text-neutral-400">
          <tr className="border-b border-neutral-200">
            {COLUMNS.map((column) => (
              <th key={column.key} scope="col" className={`pb-1.5 font-medium ${column.className}`}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {groups.map((group) => {
            const groupKey = `${group.studies[0].patientId}:${group.studyDate}`

            return (
              <XrayStudyGroupRows key={groupKey} group={group} onOpen={openStudy} onEdit={onEdit} />
            )
          })}
        </tbody>
      </table>

      {study !== null && (studyArea !== null || study.description.trim().length > 0) && (
        <PatientXrayStudyDetailModal
          study={study}
          areaLabel={studyArea}
          areaPickerOpen={areaModalOpen}
          onPickArea={() => setAreaModalOpen(true)}
          onClose={closeDetail}
          onSaved={onRefresh}
        />
      )}

      {/* Rendered after the detail window: the body markers stay on top of what they feed. */}
      {areaModalOpen && (
        <PatientXrayStudyAreaModal
          onClose={() => setAreaModalOpen(false)}
          onAreaSelect={selectArea}
        />
      )}
    </>
  )
}
