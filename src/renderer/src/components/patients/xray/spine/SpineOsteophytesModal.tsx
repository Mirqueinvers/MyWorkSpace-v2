import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  OSTEOPHYTE_GROUPS,
  OSTEOPHYTE_SIZES,
  OSTEOPHYTE_SURFACES,
  SPONDYLOSIS_CLOSURES,
  SPONDYLOSIS_GROUP,
  SPONDYLOSIS_SURFACES,
  osteophytesDescription,
  type OsteophyteGroup,
  type OsteophyteNote,
  type OsteophyteSize,
  type OsteophyteSurface,
  type SpondylosisClosure,
  type SpondylosisNote,
  type SpondylosisSurface
} from './description/osteophytes'
import { SPINE_LEVELS, type SpineSection } from './section'
import { vertebraClassName, type VertebraState } from './vertebrae'

interface SpineOsteophytesModalProps {
  section: SpineSection
  onAddText: (text: string) => void
  onClose: () => void
}

/** One vertebra assigned to the group of a size and a surface, or of a spondylosis pair. */
interface SizePick {
  size: OsteophyteSize
  surface: OsteophyteSurface
  index: number
}

interface SpondylosisPick {
  surface: SpondylosisSurface
  closure: SpondylosisClosure
  index: number
}

const togglePick = <Pick,>(
  picks: readonly Pick[],
  pick: Pick,
  isSame: (left: Pick, right: Pick) => boolean
): readonly Pick[] =>
  picks.some((candidate) => isSame(candidate, pick))
    ? picks.filter((candidate) => !isSame(candidate, pick))
    : [...picks, pick]

const addPick = <Pick,>(
  picks: readonly Pick[],
  pick: Pick,
  isSame: (left: Pick, right: Pick) => boolean
): readonly Pick[] =>
  picks.some((candidate) => isSame(candidate, pick)) ? picks : [...picks, pick]

const isSameSizePick = (left: SizePick, right: SizePick): boolean =>
  left.size === right.size && left.surface === right.surface && left.index === right.index

const isSameSpondylosisPick = (left: SpondylosisPick, right: SpondylosisPick): boolean =>
  left.surface === right.surface && left.closure === right.closure && left.index === right.index

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

const addButtonClassName =
  'rounded-md bg-sky-700 px-3 py-1 text-sm font-medium text-white outline-none transition-colors ' +
  'duration-100 hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  'disabled:cursor-default disabled:bg-neutral-300'

const surfaceButtonClassName = (isPicked: boolean): string =>
  'flex-1 rounded-md border px-3 py-2 text-sm font-medium outline-none transition-colors duration-100 ' +
  'focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 text-white'
    : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900')

// The four group labels and the spondylosis rows share one line each, so they get a smaller font.
const optionButtonClassName = (isPicked: boolean): string =>
  'min-w-0 flex-1 rounded-md border px-2 py-1.5 text-xs leading-tight font-medium outline-none ' +
  'transition-colors duration-100 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 text-white'
    : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900')

const sizeNotesOf = (picks: readonly SizePick[]): OsteophyteNote[] =>
  OSTEOPHYTE_SIZES.flatMap((size) =>
    OSTEOPHYTE_SURFACES.flatMap((surface) => {
      const picked = picks
        .filter((pick) => pick.size === size && pick.surface === surface)
        .map((pick) => pick.index)

      return picked.length === 0 ? [] : [{ size, surface, picked }]
    })
  )

const spondylosisNotesOf = (picks: readonly SpondylosisPick[]): SpondylosisNote[] =>
  SPONDYLOSIS_SURFACES.flatMap((surface) =>
    SPONDYLOSIS_CLOSURES.flatMap((closure) => {
      const picked = picks
        .filter((pick) => pick.surface === surface && pick.closure === closure)
        .map((pick) => pick.index)

      return picked.length === 0 ? [] : [{ surface, closure, picked }]
    })
  )

export default function SpineOsteophytesModal({
  section,
  onAddText,
  onClose
}: SpineOsteophytesModalProps): React.JSX.Element {
  const [surface, setSurface] = useState<OsteophyteSurface>('Передние')
  const [group, setGroup] = useState<OsteophyteGroup>('Мелкие (1-3 мм)')
  const [spondylosisSurface, setSpondylosisSurface] = useState<SpondylosisSurface>('Спереди')
  const [closure, setClosure] = useState<SpondylosisClosure>('Без смыкания')
  // Every group keeps its own levels, so a vertebra taken by another group stays linked.
  const [sizePicks, setSizePicks] = useState<readonly SizePick[]>([])
  const [spondylosisPicks, setSpondylosisPicks] = useState<readonly SpondylosisPick[]>([])
  const [hovered, setHovered] = useState<number | null>(null)

  const isSpondylosis = group === SPONDYLOSIS_GROUP

  const vertebrae = SPINE_LEVELS[section].picked

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onClose()
        return
      }

      // Shift pressed over a plaque that the pointer already rests on — no `mouseenter` follows.
      if (event.key !== 'Shift' || hovered === null) return

      if (isSpondylosis) {
        setSpondylosisPicks((current) =>
          addPick(
            current,
            { surface: spondylosisSurface, closure, index: hovered },
            isSameSpondylosisPick
          )
        )
        return
      }

      setSizePicks((current) =>
        addPick(current, { size: group, surface, index: hovered }, isSameSizePick)
      )
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, hovered, isSpondylosis, group, surface, spondylosisSurface, closure])

  const isPicked = (index: number): boolean =>
    isSpondylosis
      ? spondylosisPicks.some(
          (pick) =>
            pick.surface === spondylosisSurface && pick.closure === closure && pick.index === index
        )
      : sizePicks.some(
          (pick) => pick.size === group && pick.surface === surface && pick.index === index
        )

  const clickVertebra = (index: number): void => {
    if (isSpondylosis) {
      setSpondylosisPicks((current) =>
        togglePick(current, { surface: spondylosisSurface, closure, index }, isSameSpondylosisPick)
      )
      return
    }

    setSizePicks((current) => togglePick(current, { size: group, surface, index }, isSameSizePick))
  }

  // Shift turns the scheme into a brush: every plaque the pointer crosses joins the group, while a
  // click stays the only way to take one back.
  const hoverVertebra = (event: React.MouseEvent<HTMLButtonElement>, index: number): void => {
    setHovered(index)

    if (!event.shiftKey) return

    if (isSpondylosis) {
      setSpondylosisPicks((current) =>
        addPick(current, { surface: spondylosisSurface, closure, index }, isSameSpondylosisPick)
      )
      return
    }

    setSizePicks((current) => addPick(current, { size: group, surface, index }, isSameSizePick))
  }

  const vertebraState = (index: number): VertebraState => {
    if (isPicked(index)) return 'picked'

    const isLinked =
      sizePicks.some((pick) => pick.index === index) ||
      spondylosisPicks.some((pick) => pick.index === index)

    return isLinked ? 'linked' : 'normal'
  }

  const description = osteophytesDescription(
    sizeNotesOf(sizePicks),
    spondylosisNotesOf(spondylosisPicks)
  )

  const selectionCaption = isSpondylosis
    ? `Отметьте позвонки в группе «${SPONDYLOSIS_GROUP} · ${spondylosisSurface} · ${closure}».`
    : `Отметьте позвонки в группе «${group} · ${surface}».`

  const addDescription = (): void => {
    if (description === undefined) return

    onAddText(description)
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Остеофиты"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание остеофитов в текстовое поле"
            disabled={description === undefined}
            onClick={addDescription}
            className={addButtonClassName}
          >
            Добавить
          </button>
          <span className="mx-auto text-sm font-medium text-neutral-700">Остеофиты</span>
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
            <div role="group" aria-label="Поверхности тел позвонков" className="flex gap-2">
              {OSTEOPHYTE_SURFACES.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={option === surface}
                  onClick={() => setSurface(option)}
                  className={surfaceButtonClassName(option === surface)}
                >
                  {option}
                </button>
              ))}
            </div>

            <div role="group" aria-label="Степень разрастаний" className="flex gap-2">
              {OSTEOPHYTE_GROUPS.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={option === group}
                  onClick={() => setGroup(option)}
                  className={optionButtonClassName(option === group)}
                >
                  {option}
                </button>
              ))}
            </div>

            {isSpondylosis && (
              <>
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-neutral-600">Поверхность</span>
                  <div role="group" aria-label="Поверхность" className="flex gap-2">
                    {SPONDYLOSIS_SURFACES.map((option) => (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={option === spondylosisSurface}
                        onClick={() => setSpondylosisSurface(option)}
                        className={optionButtonClassName(option === spondylosisSurface)}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-neutral-600">Смыкание</span>
                  <div role="group" aria-label="Смыкание" className="flex gap-2">
                    {SPONDYLOSIS_CLOSURES.map((option) => (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={option === closure}
                        onClick={() => setClosure(option)}
                        className={optionButtonClassName(option === closure)}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="flex min-h-0 w-1/3 flex-col">
            <p className="shrink-0 px-4 pt-4 pb-1 text-xs leading-snug text-neutral-500">
              {selectionCaption}
            </p>

            <div className="no-scrollbar flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-4">
              {vertebrae.map((vertebra, index) => (
                <button
                  key={vertebra.label}
                  type="button"
                  aria-pressed={isPicked(index)}
                  onClick={() => clickVertebra(index)}
                  onMouseEnter={(event) => hoverVertebra(event, index)}
                  onMouseLeave={() => setHovered((current) => (current === index ? null : current))}
                  className={vertebraClassName(vertebra, vertebraState(index), 'compact')}
                >
                  {vertebra.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}
