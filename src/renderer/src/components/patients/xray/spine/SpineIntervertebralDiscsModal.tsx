import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  DISC_DIRECTIONS,
  DISC_SPACES_NARROWINGS,
  DISC_SPACES_NORMAL_DESCRIPTION,
  DISC_SPACES_SEVERITIES,
  discSpacesDescription,
  type DiscDirection,
  type DiscSpacesNarrowing,
  type DiscSpacesSeverity
} from './description/discs'
import { SPINE_LEVELS, type SpineSection } from './section'
import { vertebraClassName, type VertebraState } from './vertebrae'

interface SpineIntervertebralDiscsModalProps {
  section: SpineSection
  onAddText: (text: string) => void
  onClose: () => void
}

/** One vertebra assigned to the group of a severity and a direction. */
interface PickedGroup {
  severity: DiscSpacesNarrowing
  direction: DiscDirection
  index: number
}

const isSameVertebra = (group: PickedGroup, other: PickedGroup): boolean =>
  group.severity === other.severity &&
  group.direction === other.direction &&
  group.index === other.index

const addVertebra = (
  groups: readonly PickedGroup[],
  vertebra: PickedGroup
): readonly PickedGroup[] =>
  groups.some((group) => isSameVertebra(group, vertebra)) ? groups : [...groups, vertebra]

const toggleVertebra = (
  groups: readonly PickedGroup[],
  vertebra: PickedGroup
): readonly PickedGroup[] =>
  groups.some((group) => isSameVertebra(group, vertebra))
    ? groups.filter((group) => !isSameVertebra(group, vertebra))
    : [...groups, vertebra]

const DEFAULT_DIRECTION: DiscDirection = 'Равномерно'

const emptyDirections = (): Record<DiscSpacesNarrowing, DiscDirection> => ({
  Умеренно: DEFAULT_DIRECTION,
  Выраженно: DEFAULT_DIRECTION,
  Резко: DEFAULT_DIRECTION
})

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

const addButtonClassName =
  'rounded-md bg-sky-700 px-3 py-1 text-sm font-medium text-white outline-none transition-colors ' +
  'duration-100 hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  'disabled:cursor-default disabled:bg-neutral-300'

const severityButtonClassName = (isPicked: boolean): string =>
  'flex-1 rounded-md border px-3 py-2 text-sm font-medium outline-none transition-colors duration-100 ' +
  'focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 text-white'
    : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900')

const directionButtonClassName = (isPicked: boolean): string =>
  'flex-1 rounded-md border px-2 py-1.5 text-xs font-medium outline-none transition-colors ' +
  'duration-100 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 text-white'
    : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900')

export default function SpineIntervertebralDiscsModal({
  section,
  onAddText,
  onClose
}: SpineIntervertebralDiscsModalProps): React.JSX.Element {
  const [severity, setSeverity] = useState<DiscSpacesSeverity>('Норма')
  const [directions, setDirections] = useState(emptyDirections)
  const [pickedGroups, setPickedGroups] = useState<readonly PickedGroup[]>([])
  const [hovered, setHovered] = useState<number | null>(null)

  const vertebrae = SPINE_LEVELS[section].picked

  // The norm has no level to point at, so the scheme only becomes a picker under a narrowing tab.
  const narrowing = severity === 'Норма' ? null : severity
  const direction = narrowing === null ? DEFAULT_DIRECTION : directions[narrowing]

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onClose()
        return
      }

      // Shift pressed over a plaque that the pointer already rests on — no `mouseenter` follows.
      if (event.key !== 'Shift' || hovered === null || narrowing === null) return

      setPickedGroups((current) =>
        addVertebra(current, { severity: narrowing, direction, index: hovered })
      )
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, hovered, narrowing, direction])

  const isActiveGroup = (group: PickedGroup): boolean =>
    group.severity === narrowing && group.direction === direction

  const clickVertebra = (index: number): void => {
    if (narrowing === null) return

    setPickedGroups((current) => toggleVertebra(current, { severity: narrowing, direction, index }))
  }

  // Shift turns the scheme into a brush: every plaque the pointer crosses joins the group, while a
  // click stays the only way to take one back.
  const hoverVertebra = (event: React.MouseEvent<HTMLButtonElement>, index: number): void => {
    setHovered(index)

    if (!event.shiftKey || narrowing === null) return

    setPickedGroups((current) => addVertebra(current, { severity: narrowing, direction, index }))
  }

  const pickDirection = (option: DiscDirection): void => {
    if (narrowing === null) return

    setDirections((current) => {
      const next: Record<DiscSpacesNarrowing, DiscDirection> = { ...current }
      next[narrowing] = option
      return next
    })
  }

  const isPicked = (index: number): boolean =>
    pickedGroups.some((group) => isActiveGroup(group) && group.index === index)

  const plaqueState = (index: number): VertebraState => {
    if (narrowing === null) return 'dimmed'
    if (isPicked(index)) return 'picked'
    return pickedGroups.some((group) => group.index === index) ? 'linked' : 'normal'
  }

  const notes = DISC_SPACES_NARROWINGS.flatMap((candidateSeverity) =>
    DISC_DIRECTIONS.flatMap((candidateDirection) => {
      const indices = pickedGroups
        .filter(
          (group) => group.severity === candidateSeverity && group.direction === candidateDirection
        )
        .map((group) => group.index)

      return indices.length === 0
        ? []
        : [{ severity: candidateSeverity, direction: candidateDirection, picked: indices }]
    })
  )

  const description =
    narrowing === null
      ? DISC_SPACES_NORMAL_DESCRIPTION
      : notes.length === 0
        ? undefined
        : discSpacesDescription(notes)

  const selectionCaption =
    narrowing === null
      ? 'Чтобы отметить позвонки, выберите степень сужения.'
      : `Отметьте позвонки для группы «${narrowing} · ${direction}».`

  const addDescription = (): void => {
    if (description === undefined) return

    onAddText(description)
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Межпозвонковые диски"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание межпозвонковых дисков в текстовое поле"
            disabled={description === undefined}
            onClick={addDescription}
            className={addButtonClassName}
          >
            Добавить
          </button>
          <span className="mx-auto text-sm font-medium text-neutral-700">Межпозвонковые диски</span>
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
            <div role="group" aria-label="Степень сужения" className="flex gap-2">
              {DISC_SPACES_SEVERITIES.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={option === severity}
                  onClick={() => setSeverity(option)}
                  className={severityButtonClassName(option === severity)}
                >
                  {option}
                </button>
              ))}
            </div>

            {narrowing !== null && (
              <div role="group" aria-label="Направление сужения" className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-neutral-600">Направление сужения</span>
                <div className="flex gap-2">
                  {DISC_DIRECTIONS.map((option) => (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={option === direction}
                      onClick={() => pickDirection(option)}
                      className={directionButtonClassName(option === direction)}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex min-h-0 w-1/3 flex-col">
            <p className="shrink-0 px-4 pt-4 pb-1 text-xs leading-snug text-neutral-500">
              {selectionCaption}
            </p>

            <div className="no-scrollbar flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-4">
              {vertebrae.map((vertebra, index) => {
                const state = plaqueState(index)

                return (
                  <button
                    key={vertebra.label}
                    type="button"
                    disabled={narrowing === null}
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
