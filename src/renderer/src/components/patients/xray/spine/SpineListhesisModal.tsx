import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  LISTHESIS_DEGREES,
  LISTHESIS_GROUPS,
  LISTHESIS_KINDS,
  LISTHESIS_NORMAL_DESCRIPTION,
  LISTHESIS_SIDES,
  listhesisDescription,
  type ListhesisDegree,
  type ListhesisKind,
  type ListhesisNote,
  type ListhesisSide
} from './description/listhesis'
import { SPINE_LEVELS, type SpineSection } from './section'
import { vertebraClassName, type Vertebra, type VertebraState } from './vertebrae'

interface SpineListhesisModalProps {
  section: SpineSection
  onAddText: (text: string) => void
  onClose: () => void
}

type ListhesisTab = 'Норма' | ListhesisKind

const TABS: readonly ListhesisTab[] = ['Норма', ...LISTHESIS_KINDS]

/** One kind (or one side of the lateral kind) keeps its own degree and pair of vertebrae. */
interface ListhesisDraft {
  kind: ListhesisKind
  side: ListhesisSide | null
  degree: ListhesisDegree | null
  picked: readonly number[]
}

const emptyDrafts = (): readonly ListhesisDraft[] =>
  LISTHESIS_GROUPS.map((group) => ({ ...group, degree: null, picked: [] }))

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

const addButtonClassName =
  'rounded-md bg-sky-700 px-3 py-1 text-sm font-medium text-white outline-none transition-colors ' +
  'duration-100 hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  'disabled:cursor-default disabled:bg-neutral-300'

const typeButtonClassName = (isPicked: boolean): string =>
  'flex-1 rounded-md border px-3 py-2 text-sm font-medium outline-none transition-colors duration-100 ' +
  'focus-visible:ring-2 focus-visible:ring-sky-300 ' +
  (isPicked
    ? 'border-transparent bg-sky-700 text-white'
    : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900')

function selectionCaption(
  vertebrae: readonly Vertebra[],
  degree: ListhesisDegree | null,
  picked: readonly number[]
): string {
  if (picked.length === 0) return 'Отметьте два смежных позвонка: вышележащий и нижележащий.'
  if (picked.length === 1) return 'Выберите смежный позвонок, чтобы замкнуть сегмент.'

  const upper = vertebrae[picked[0]].label
  const lower = vertebrae[picked[1]].label

  return degree === null
    ? `Сегмент ${upper}–${lower}. Выберите степень смещения.`
    : `Сегмент ${upper}–${lower}.`
}

export default function SpineListhesisModal({
  section,
  onAddText,
  onClose
}: SpineListhesisModalProps): React.JSX.Element {
  const [tab, setTab] = useState<ListhesisTab>('Норма')
  const [side, setSide] = useState<ListhesisSide | null>(null)
  const [drafts, setDrafts] = useState(emptyDrafts)

  const vertebrae = SPINE_LEVELS[section].picked

  const activeKind: ListhesisKind | null = tab === 'Норма' ? null : tab
  const activeSide = tab === 'Латеролистез' ? side : null
  const activeIndex = drafts.findIndex(
    (draft) => draft.kind === activeKind && draft.side === activeSide
  )
  const activeDraft = activeIndex < 0 ? null : drafts[activeIndex]
  const degree = activeDraft?.degree ?? null
  const picked = activeDraft?.picked ?? []

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const updateActiveDraft = (change: (draft: ListhesisDraft) => ListhesisDraft): void => {
    if (activeIndex < 0) return

    setDrafts((current) =>
      current.map((draft, position) => (position === activeIndex ? change(draft) : draft))
    )
  }

  const pickDegree = (option: ListhesisDegree): void => {
    updateActiveDraft((draft) => ({ ...draft, degree: option }))
  }

  const pickVertebra = (index: number): void => {
    updateActiveDraft((draft) => {
      if (draft.picked.includes(index)) {
        return { ...draft, picked: draft.picked.filter((candidate) => candidate !== index) }
      }

      if (draft.picked.length !== 1) return { ...draft, picked: [index] }

      // Listhesis is described only between neighbouring bodies, so the pair is always a segment.
      const first = draft.picked[0]
      return { ...draft, picked: [Math.min(first, index), Math.max(first, index)] }
    })
  }

  // A segment is closed by a neighbour of its first vertebra, so the rest of the spine is out of reach.
  const isOutOfReach = (index: number): boolean =>
    picked.length === 1 && !picked.includes(index) && Math.abs(picked[0] - index) !== 1

  const vertebraState = (index: number): VertebraState => {
    if (activeDraft === null) return 'dimmed'
    if (picked.includes(index)) return 'picked'
    if (isOutOfReach(index)) return 'dimmed'

    const isLinked = drafts.some(
      (draft, position) => position !== activeIndex && draft.picked.includes(index)
    )

    return isLinked ? 'linked' : 'normal'
  }

  const notes = LISTHESIS_GROUPS.flatMap((group, position): ListhesisNote[] => {
    const draft = drafts[position]
    if (draft.degree === null || draft.picked.length < 2) return []

    return [
      {
        kind: group.kind,
        side: group.side,
        degree: draft.degree,
        upper: draft.picked[0],
        lower: draft.picked[1]
      }
    ]
  })

  const description =
    notes.length > 0
      ? listhesisDescription(notes)
      : tab === 'Норма'
        ? LISTHESIS_NORMAL_DESCRIPTION
        : undefined

  const isActiveComplete =
    activeDraft !== null && activeDraft.degree !== null && activeDraft.picked.length === 2
  const isActiveEmpty =
    activeDraft === null || (activeDraft.degree === null && activeDraft.picked.length === 0)
  const canAdd = description !== undefined && (isActiveComplete || isActiveEmpty)

  const schemeCaption =
    tab === 'Норма'
      ? 'Чтобы отметить позвонки, выберите вид смещения.'
      : tab === 'Латеролистез' && side === null
        ? 'Выберите сторону смещения.'
        : selectionCaption(vertebrae, degree, picked)

  const addDescription = (): void => {
    if (description === undefined) return

    onAddText(description)
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Листез"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание листеза в текстовое поле"
            disabled={!canAdd}
            onClick={addDescription}
            className={addButtonClassName}
          >
            Добавить
          </button>
          <span className="mx-auto text-sm font-medium text-neutral-700">Листез</span>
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
            <div role="group" aria-label="Вид смещения" className="flex gap-2">
              {TABS.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={option === tab}
                  onClick={() => setTab(option)}
                  className={typeButtonClassName(option === tab)}
                >
                  {option}
                </button>
              ))}
            </div>

            {tab === 'Латеролистез' && (
              <div role="group" aria-label="Сторона смещения" className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-neutral-600">Сторона смещения</span>
                <div className="flex gap-2">
                  {LISTHESIS_SIDES.map((option) => (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={option === side}
                      onClick={() => setSide(option)}
                      className={typeButtonClassName(option === side)}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeDraft !== null && (
              <div role="group" aria-label="Степень смещения" className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-neutral-600">Степень смещения</span>
                <div className="flex gap-2">
                  {LISTHESIS_DEGREES.map((option) => (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={option === degree}
                      onClick={() => pickDegree(option)}
                      className={typeButtonClassName(option === degree)}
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
              {schemeCaption}
            </p>

            <div className="no-scrollbar flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-4">
              {vertebrae.map((vertebra, index) => (
                <button
                  key={vertebra.label}
                  type="button"
                  disabled={activeDraft === null || isOutOfReach(index)}
                  aria-pressed={picked.includes(index)}
                  onClick={() => pickVertebra(index)}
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
