import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ENDPLATE_SCLEROSIS_SEVERITIES,
  ENDPLATE_SEVERITIES,
  SCHMORL_NODES_TAB,
  SCHMORL_PLATES,
  endplateDescription,
  type EndplateSclerosisNote,
  type EndplateSclerosisSeverity,
  type EndplateTab,
  type SchmorlNode,
  type SchmorlPlate
} from './description/endplates'
import { SPINE_LEVELS, type SpineSection } from './section'
import { vertebraClassName, type VertebraState } from './vertebrae'

interface SpineEndplatesModalProps {
  section: SpineSection
  onAddText: (text: string) => void
  onClose: () => void
}

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

const addButtonClassName =
  'rounded-md bg-sky-700 px-3 py-1 text-sm font-medium text-white outline-none transition-colors ' +
  'duration-100 hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  'disabled:cursor-default disabled:bg-neutral-300'

// The four long labels share one row, so they get a smaller font and a tighter horizontal padding.
const severityButtonClassName = (isPicked: boolean): string =>
  'min-w-0 flex-1 rounded-md border px-2 py-2 text-xs leading-tight font-medium outline-none ' +
  'transition-colors duration-100 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 text-white'
    : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900')

const wideButtonClassName = (isPicked: boolean): string =>
  'w-full rounded-md border px-3 py-2 text-sm font-medium outline-none transition-colors ' +
  'duration-100 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 text-white'
    : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900')

// No fixed height: the button stretches with the severity row next to it.
const iconButtonClassName = (isPicked: boolean): string =>
  'flex w-9 shrink-0 items-center justify-center rounded-md border outline-none ' +
  'transition-colors duration-100 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 text-white'
    : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900')

type SclerosisPicks = Record<EndplateSclerosisSeverity, readonly number[]>

const emptySclerosisPicks = (): SclerosisPicks => ({
  'Слабо выраженный': [],
  Умеренный: [],
  Выраженный: []
})

export default function SpineEndplatesModal({
  section,
  onAddText,
  onClose
}: SpineEndplatesModalProps): React.JSX.Element {
  const [tab, setTab] = useState<EndplateTab>('Норма')
  const [sclerosisPicks, setSclerosisPicks] = useState(emptySclerosisPicks)
  // A vertebra carries a node on either plate, so the Schmorl picks are stored per plate.
  const [nodes, setNodes] = useState<readonly SchmorlNode[]>([])
  const [currentVertebra, setCurrentVertebra] = useState<number | null>(null)
  const [hovered, setHovered] = useState<number | null>(null)

  const vertebrae = SPINE_LEVELS[section].picked

  const isNorm = tab === 'Норма'
  const isSchmorl = tab === SCHMORL_NODES_TAB
  // The norm has no level to point at, so the scheme stays a grey reference.
  const sclerosisSeverity: EndplateSclerosisSeverity | null =
    tab === 'Норма' || tab === SCHMORL_NODES_TAB ? null : tab

  const pickedSclerosis = sclerosisSeverity === null ? [] : sclerosisPicks[sclerosisSeverity]

  const addSclerosisVertebra = useCallback(
    (severity: EndplateSclerosisSeverity, index: number): void => {
      setSclerosisPicks((current) =>
        current[severity].includes(index)
          ? current
          : { ...current, [severity]: [...current[severity], index] }
      )
    },
    []
  )

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onClose()
        return
      }

      // Shift pressed over a plaque that the pointer already rests on — no `mouseenter` follows.
      if (event.key !== 'Shift' || hovered === null || sclerosisSeverity === null) return

      addSclerosisVertebra(sclerosisSeverity, hovered)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, hovered, sclerosisSeverity, addSclerosisVertebra])

  const clickVertebra = (index: number): void => {
    if (isSchmorl) {
      setCurrentVertebra(index)
      return
    }
    if (sclerosisSeverity === null) return

    setSclerosisPicks((current) => {
      const indices = current[sclerosisSeverity]

      return {
        ...current,
        [sclerosisSeverity]: indices.includes(index)
          ? indices.filter((candidate) => candidate !== index)
          : [...indices, index]
      }
    })
  }

  // Shift turns the scheme into a brush: every plaque the pointer crosses joins the group, while a
  // click stays the only way to take one back.
  const hoverVertebra = (event: React.MouseEvent<HTMLButtonElement>, index: number): void => {
    setHovered(index)

    if (!event.shiftKey || sclerosisSeverity === null) return

    addSclerosisVertebra(sclerosisSeverity, index)
  }

  const hasNode = (index: number, plate: SchmorlPlate): boolean =>
    nodes.some((node) => node.index === index && node.plate === plate)

  const togglePlate = (plate: SchmorlPlate): void => {
    if (currentVertebra === null) return

    setNodes((current) =>
      current.some((node) => node.index === currentVertebra && node.plate === plate)
        ? current.filter((node) => !(node.index === currentVertebra && node.plate === plate))
        : [...current, { index: currentVertebra, plate }]
    )
  }

  const vertebraState = (index: number): VertebraState => {
    if (isNorm) return 'dimmed'
    if (isSchmorl) {
      if (index === currentVertebra) return 'picked'
      return nodes.some((node) => node.index === index) ? 'linked' : 'normal'
    }
    if (pickedSclerosis.includes(index)) return 'picked'

    return ENDPLATE_SCLEROSIS_SEVERITIES.some((severity) =>
      sclerosisPicks[severity].includes(index)
    )
      ? 'linked'
      : 'normal'
  }

  const schemeCaption = isNorm
    ? 'Чтобы отметить позвонки, выберите степень склероза.'
    : isSchmorl
      ? 'Выберите позвонок, чтобы отметить его замыкательные пластинки.'
      : `Отметьте позвонки для группы «${tab}».`

  const sclerosisNotes: readonly EndplateSclerosisNote[] = ENDPLATE_SCLEROSIS_SEVERITIES.map(
    (severity) => ({ severity, picked: sclerosisPicks[severity] })
  )

  const addDescription = (): void => {
    onAddText(endplateDescription(sclerosisNotes, nodes))
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Замыкательные пластинки"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание замыкательных пластинок в текстовое поле"
            onClick={addDescription}
            className={addButtonClassName}
          >
            Добавить
          </button>
          <span className="mx-auto text-sm font-medium text-neutral-700">
            Замыкательные пластинки
          </span>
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

        <div className="flex min-h-0 flex-1">
          <div className="no-scrollbar flex min-h-0 w-2/3 flex-col gap-3 overflow-y-auto border-r border-neutral-100 p-4">
            <div className="flex gap-2">
              <div
                role="group"
                aria-label="Степень выраженности изменений"
                className="flex min-w-0 flex-1 gap-2"
              >
                {ENDPLATE_SEVERITIES.map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={option === tab}
                    onClick={() => setTab(option)}
                    className={severityButtonClassName(option === tab)}
                  >
                    {option}
                  </button>
                ))}
              </div>

              <button
                type="button"
                aria-label={SCHMORL_NODES_TAB}
                title={SCHMORL_NODES_TAB}
                aria-pressed={isSchmorl}
                onClick={() => setTab(SCHMORL_NODES_TAB)}
                className={iconButtonClassName(isSchmorl)}
              >
                {/* The plate itself: line — semi-oval depression — line. */}
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2 10h6q4 7 8 0h6" />
                </svg>
              </button>
            </div>

            {isSchmorl &&
              (currentVertebra === null ? (
                <p className="text-xs leading-snug text-neutral-500">Выберите позвонок в схеме.</p>
              ) : (
                <div
                  role="group"
                  aria-label="Замыкательные пластинки позвонка"
                  className="flex flex-col gap-2"
                >
                  {SCHMORL_PLATES.map((plate) => (
                    <button
                      key={plate}
                      type="button"
                      aria-pressed={hasNode(currentVertebra, plate)}
                      onClick={() => togglePlate(plate)}
                      className={wideButtonClassName(hasNode(currentVertebra, plate))}
                    >
                      {plate} замыкательная пластинка
                    </button>
                  ))}
                </div>
              ))}
          </div>

          <div className="flex min-h-0 w-1/3 flex-col">
            <p className="shrink-0 px-4 pt-4 pb-1 text-xs leading-snug text-neutral-500">
              {schemeCaption}
            </p>

            <div className="no-scrollbar flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-4">
              {vertebrae.map((vertebra, index) => {
                const state = vertebraState(index)

                return (
                  <button
                    key={vertebra.label}
                    type="button"
                    disabled={isNorm}
                    aria-pressed={state === 'picked'}
                    onClick={() => clickVertebra(index)}
                    onMouseEnter={(event) => hoverVertebra(event, index)}
                    onMouseLeave={() =>
                      setHovered((current) => (current === index ? null : current))
                    }
                    className={vertebraClassName(vertebra, state, 'compact')}
                  >
                    {vertebra.label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
