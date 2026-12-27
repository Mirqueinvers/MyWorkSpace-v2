import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  MAXILLARY_SINUS_CATARRHAL_FORMS,
  MAXILLARY_SINUS_EXUDATIVE_LEVELS,
  maxillarySinusDescription,
  maxillarySinusMarkLabel,
  type MaxillarySinusMark,
  type MaxillarySinusMarks,
  type MaxillarySinusSide
} from './description/maxillary'
import {
  FRONTAL_SINUS_CATARRHAL_FORMS,
  FRONTAL_SINUS_EXUDATIVE_LEVELS,
  frontalSinusDescription,
  frontalSinusMarkLabel,
  type FrontalSinusMark,
  type FrontalSinusMarks,
  type FrontalSinusSide
} from './description/frontal'
import {
  NASAL_SEPTUM_DEVIATIONS,
  nasalSeptumDescription,
  type NasalSeptumMark
} from './description/septum'
import {
  NASAL_PASSAGE_EDEMAS,
  nasalPassageDescription,
  type NasalPassageEdema,
  type NasalPassageMarks,
  type NasalPassageSide
} from './description/passages'
import SinusMarker, { type SinusMarkGroup, type SinusMarkOption } from './SinusMarker'
import sinusesImage from '../../../../assets/sinuses/ppn.jpg'

interface SinusesModalProps {
  onAddText: (text: string) => void
  onClose: () => void
}

const closeButtonClassName =
  'flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm leading-none ' +
  'text-neutral-500 transition-colors duration-100 hover:bg-neutral-200 hover:text-neutral-900 ' +
  'focus-visible:bg-neutral-200 focus-visible:text-neutral-900 focus-visible:outline-none'

const addButtonClassName =
  'rounded-md bg-sky-700 px-3 py-1 text-sm font-medium text-white outline-none transition-colors ' +
  'duration-100 hover:bg-sky-800 focus-visible:ring-2 focus-visible:ring-sky-300'

const lateralisationMarkClassName =
  'pointer-events-none absolute top-3 z-10 flex h-12 w-12 items-center justify-center text-2xl ' +
  'leading-none font-semibold text-white'

const EMPTY_MAXILLARY_SINUS_MARKS: MaxillarySinusMarks = { right: null, left: null }
const EMPTY_FRONTAL_SINUS_MARKS: FrontalSinusMarks = { right: null, left: null }
const EMPTY_NASAL_PASSAGE_MARKS: NasalPassageMarks = { right: null, left: null }

const SINUSES_PREAMBLE =
  'На представленных рентгенограммах придаточных пазух носа, выполненных в носоподбородочной ' +
  'проекции, костно-деструктивных и костно-травматических изменений не выявлено.'

/** Catarrh and exudate offer the same options for both pairs; only the wording of the two differs. */
const maxillarySinusGroups: SinusMarkGroup<MaxillarySinusMark>[] = [
  {
    caption: 'Катаральный',
    options: MAXILLARY_SINUS_CATARRHAL_FORMS.map<SinusMarkOption<MaxillarySinusMark>>((form) => ({
      label: form,
      mark: { kind: 'Катаральный', form }
    }))
  },
  {
    caption: 'Экссудативный',
    options: MAXILLARY_SINUS_EXUDATIVE_LEVELS.map<SinusMarkOption<MaxillarySinusMark>>((level) => ({
      label: level,
      mark: { kind: 'Экссудативный', level }
    }))
  }
]

const maxillarySinusMarks: SinusMarkOption<MaxillarySinusMark>[] = [
  { label: 'Киста', mark: { kind: 'Киста' } }
]

const frontalSinusGroups: SinusMarkGroup<FrontalSinusMark>[] = [
  {
    caption: 'Катаральный',
    options: FRONTAL_SINUS_CATARRHAL_FORMS.map<SinusMarkOption<FrontalSinusMark>>((form) => ({
      label: form,
      mark: { kind: 'Катаральный', form }
    }))
  },
  {
    caption: 'Экссудативный',
    options: FRONTAL_SINUS_EXUDATIVE_LEVELS.map<SinusMarkOption<FrontalSinusMark>>((level) => ({
      label: level,
      mark: { kind: 'Экссудативный', level }
    }))
  }
]

const frontalSinusMarks: SinusMarkOption<FrontalSinusMark>[] = [
  { label: 'Гипоплазия', mark: { kind: 'Гипоплазия' } },
  { label: 'Аплазия', mark: { kind: 'Аплазия' } }
]

const nasalSeptumMarks: SinusMarkOption<NasalSeptumMark>[] = NASAL_SEPTUM_DEVIATIONS.map(
  (deviation) => ({ label: deviation, mark: deviation })
)

const nasalPassageMarks: SinusMarkOption<NasalPassageEdema>[] = NASAL_PASSAGE_EDEMAS.map(
  (edema) => ({ label: edema, mark: edema })
)

// The anchors are tuned by eye on the picture: the maxillary pair in its own row, the frontal pair far
// above it, the septum on the midline between them, and the nasal passages flanking the septum one
// centimetre below and one outwards from it. A direct view shows the patient's right sinus on the left
// of the picture, hence the mirrored anchors; the list grows outwards, away from the centre, so the
// panels of one pair never meet.
const rightMaxillarySinusPosition = 'top-[calc(50%_+_1.7cm)] left-[calc(50%_-_4.3cm)]'
const leftMaxillarySinusPosition = 'top-[calc(50%_+_1.7cm)] left-[calc(50%_+_4.3cm)]'
const rightFrontalSinusPosition = 'top-[calc(50%_-_6cm)] left-[calc(50%_-_1.8cm)]'
const leftFrontalSinusPosition = 'top-[calc(50%_-_6cm)] left-[calc(50%_+_1.4cm)]'
const nasalSeptumPosition = 'top-[calc(50%_+_0.2cm)] left-1/2'
const rightNasalPassagePosition = 'top-[calc(50%_+_1.8cm)] left-[calc(50%_-_1.3cm)]'
const leftNasalPassagePosition = 'top-[calc(50%_+_1.8cm)] left-[calc(50%_+_1.3cm)]'

export default function SinusesModal({ onAddText, onClose }: SinusesModalProps): React.JSX.Element {
  const [maxillarySinuses, setMaxillarySinuses] = useState(EMPTY_MAXILLARY_SINUS_MARKS)
  const [frontalSinuses, setFrontalSinuses] = useState(EMPTY_FRONTAL_SINUS_MARKS)
  const [nasalSeptum, setNasalSeptum] = useState<NasalSeptumMark | null>(null)
  const [nasalPassages, setNasalPassages] = useState(EMPTY_NASAL_PASSAGE_MARKS)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const setMaxillarySinus = (side: MaxillarySinusSide, mark: MaxillarySinusMark | null): void => {
    setMaxillarySinuses((current) => ({ ...current, [side]: mark }))
  }

  const setFrontalSinus = (side: FrontalSinusSide, mark: FrontalSinusMark | null): void => {
    setFrontalSinuses((current) => ({ ...current, [side]: mark }))
  }

  const setNasalPassage = (side: NasalPassageSide, mark: NasalPassageEdema | null): void => {
    setNasalPassages((current) => ({ ...current, [side]: mark }))
  }

  const description = [
    SINUSES_PREAMBLE,
    frontalSinusDescription(frontalSinuses),
    maxillarySinusDescription(maxillarySinuses),
    nasalSeptumDescription(nasalSeptum),
    nasalPassageDescription(nasalPassages)
  ].join('\n')

  const addDescription = (): void => {
    // A whole conclusion block starts one blank line below the text above it.
    onAddText(`\n${description}`)
    onClose()
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Пазухи"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-neutral-900/40 p-4"
    >
      <div className="flex h-[48rem] max-h-full w-full max-w-[72rem] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
        <header className="flex shrink-0 items-center gap-2 border-b border-neutral-100 px-4 py-2.5">
          <button
            type="button"
            aria-label="Добавить описание пазух в текстовое поле"
            onClick={addDescription}
            className={`mr-auto ${addButtonClassName}`}
          >
            Добавить
          </button>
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

        {/* The frame is wider than the picture (≈1.59 against 1.5), so the picture is covered instead
            of contained: it fills the frame edge to edge and is cropped a little at the top and
            bottom. */}
        <div className="relative min-h-0 flex-1">
          <span aria-hidden="true" className={`${lateralisationMarkClassName} left-3`}>
            R
          </span>
          <span aria-hidden="true" className={`${lateralisationMarkClassName} right-3`}>
            L
          </span>
          <div
            role="img"
            aria-label="Рентгенограмма придаточных пазух носа в прямой проекции"
            className="h-full w-full bg-neutral-100 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: `url(${sinusesImage})` }}
          />
          <SinusMarker
            label="Верхнечелюстная пазуха справа"
            value={maxillarySinuses.right}
            onChange={(mark) => setMaxillarySinus('right', mark)}
            groups={maxillarySinusGroups}
            marks={maxillarySinusMarks}
            summary={maxillarySinusMarkLabel}
            className={rightMaxillarySinusPosition}
            align="end"
          />
          <SinusMarker
            label="Верхнечелюстная пазуха слева"
            value={maxillarySinuses.left}
            onChange={(mark) => setMaxillarySinus('left', mark)}
            groups={maxillarySinusGroups}
            marks={maxillarySinusMarks}
            summary={maxillarySinusMarkLabel}
            className={leftMaxillarySinusPosition}
            align="start"
          />
          <SinusMarker
            label="Лобная пазуха справа"
            value={frontalSinuses.right}
            onChange={(mark) => setFrontalSinus('right', mark)}
            groups={frontalSinusGroups}
            marks={frontalSinusMarks}
            summary={frontalSinusMarkLabel}
            className={rightFrontalSinusPosition}
            align="end"
          />
          <SinusMarker
            label="Лобная пазуха слева"
            value={frontalSinuses.left}
            onChange={(mark) => setFrontalSinus('left', mark)}
            groups={frontalSinusGroups}
            marks={frontalSinusMarks}
            summary={frontalSinusMarkLabel}
            className={leftFrontalSinusPosition}
            align="start"
          />
          <SinusMarker
            label="Носовая перегородка"
            value={nasalSeptum}
            onChange={setNasalSeptum}
            groups={[]}
            marks={nasalSeptumMarks}
            summary={(mark) => mark}
            className={nasalSeptumPosition}
          />
          <SinusMarker
            label="Правый носовой ход"
            value={nasalPassages.right}
            onChange={(mark) => setNasalPassage('right', mark)}
            groups={[]}
            marks={nasalPassageMarks}
            summary={(mark) => mark}
            className={rightNasalPassagePosition}
            align="end"
          />
          <SinusMarker
            label="Левый носовой ход"
            value={nasalPassages.left}
            onChange={(mark) => setNasalPassage('left', mark)}
            groups={[]}
            marks={nasalPassageMarks}
            summary={(mark) => mark}
            className={leftNasalPassagePosition}
            align="start"
          />
        </div>
      </div>
    </div>,
    document.body
  )
}
