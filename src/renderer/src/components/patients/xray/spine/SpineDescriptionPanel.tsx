import { useEffect, useState } from 'react'
import NormalDescriptionButton from '../common/NormalDescriptionButton'
import { KYPHOSIS_DESCRIPTIONS, KYPHOSIS_VARIANTS } from './description/kyphosis'
import { KIMMERLE_DESCRIPTIONS, KIMMERLE_VARIANTS } from './description/kimmerle'
import { LORDOSIS_DESCRIPTIONS, LORDOSIS_VARIANTS } from './description/lordosis'
import {
  CERVICAL_SPINE_NORMAL_DESCRIPTION,
  CERVICAL_SPINE_NORMAL_DIAGNOSIS,
  SPINE_NORMAL_DESCRIPTION,
  SPINE_NORMAL_DIAGNOSIS,
  THORACIC_SPINE_NORMAL_DESCRIPTION,
  THORACIC_SPINE_NORMAL_DIAGNOSIS,
  THORACOLUMBAR_SPINE_NORMAL_DESCRIPTION,
  THORACOLUMBAR_SPINE_NORMAL_DIAGNOSIS
} from './description/normal'
import {
  PARAVERTEBRAL_DESCRIPTIONS,
  PARAVERTEBRAL_VARIANTS,
  type ParavertebralVariant
} from './description/paravertebral'
import type { SpineSection } from './section'
import SpineColumnModal from './SpineColumnModal'
import SpineEndplatesModal from './SpineEndplatesModal'
import SpineIntervertebralDiscsModal from './SpineIntervertebralDiscsModal'
import SpineListhesisModal from './SpineListhesisModal'
import SpineOsteophytesModal from './SpineOsteophytesModal'
import SpineProjectionsModal from './SpineProjectionsModal'
import SpineScoliosisModal from './SpineScoliosisModal'

export interface SpineDescriptionPanelProps {
  section?: SpineSection
  onAddText: (text: string) => void
  onSetDiagnosis: (text: string) => void
  onStackedOpenChange: (open: boolean) => void
}

/** A plaque that unfolds into a short row of variants instead of opening a window. */
interface InlinePlaque {
  caption: string
  variants: readonly string[]
  descriptions: Readonly<Record<string, string>>
}

interface NormalBlock {
  description: string
  diagnosis: string
}

const LORDOSIS_PLAQUE: InlinePlaque = {
  caption: 'Лордоз',
  variants: LORDOSIS_VARIANTS,
  descriptions: LORDOSIS_DESCRIPTIONS
}

const KYPHOSIS_PLAQUE: InlinePlaque = {
  caption: 'Кифоз',
  variants: KYPHOSIS_VARIANTS,
  descriptions: KYPHOSIS_DESCRIPTIONS
}

const KIMMERLE_PLAQUE: InlinePlaque = {
  caption: 'Аномалия Киммерле',
  variants: KIMMERLE_VARIANTS,
  descriptions: KIMMERLE_DESCRIPTIONS
}

// The lumbar section curves into a lordosis, the thoracic one into a kyphosis, and the
// thoracolumbar study covers both curves. The cervical study has no curve of its own to offer and
// takes the Kimmerle anomaly plaque instead.
const INLINE_PLAQUES: Record<SpineSection, readonly InlinePlaque[]> = {
  cervical: [KIMMERLE_PLAQUE],
  lumbar: [LORDOSIS_PLAQUE],
  thoracic: [KYPHOSIS_PLAQUE],
  thoracolumbar: [KYPHOSIS_PLAQUE, LORDOSIS_PLAQUE]
}

const NORMAL_BLOCKS: Record<SpineSection, NormalBlock> = {
  cervical: {
    description: CERVICAL_SPINE_NORMAL_DESCRIPTION,
    diagnosis: CERVICAL_SPINE_NORMAL_DIAGNOSIS
  },
  lumbar: { description: SPINE_NORMAL_DESCRIPTION, diagnosis: SPINE_NORMAL_DIAGNOSIS },
  thoracic: {
    description: THORACIC_SPINE_NORMAL_DESCRIPTION,
    diagnosis: THORACIC_SPINE_NORMAL_DIAGNOSIS
  },
  thoracolumbar: {
    description: THORACOLUMBAR_SPINE_NORMAL_DESCRIPTION,
    diagnosis: THORACOLUMBAR_SPINE_NORMAL_DIAGNOSIS
  }
}

const buttonClassName =
  'flex w-full items-center justify-center rounded-md border border-neutral-300 px-3 py-2 text-center ' +
  'text-sm font-medium text-neutral-700 outline-none transition-colors duration-100 ' +
  'hover:bg-neutral-100 hover:text-neutral-900 focus-visible:ring-2 focus-visible:ring-sky-300'

// Plaques that unfold into a two-column row of short buttons get a tighter horizontal padding.
const narrowButtonClassName = `${buttonClassName} px-2`

export default function SpineDescriptionPanel({
  section = 'lumbar',
  onAddText,
  onSetDiagnosis,
  onStackedOpenChange
}: SpineDescriptionPanelProps): React.JSX.Element {
  const [projectionsOpen, setProjectionsOpen] = useState(false)
  const [columnOpen, setColumnOpen] = useState(false)
  const [discsOpen, setDiscsOpen] = useState(false)
  const [endplatesOpen, setEndplatesOpen] = useState(false)
  const [osteophytesOpen, setOsteophytesOpen] = useState(false)
  const [scoliosisOpen, setScoliosisOpen] = useState(false)
  const [openInline, setOpenInline] = useState<string | null>(null)
  const [listhesisOpen, setListhesisOpen] = useState(false)
  const [paravertebralOpen, setParavertebralOpen] = useState(false)

  const stackedOpen =
    projectionsOpen ||
    columnOpen ||
    discsOpen ||
    endplatesOpen ||
    osteophytesOpen ||
    scoliosisOpen ||
    listhesisOpen

  useEffect(() => {
    onStackedOpenChange(stackedOpen)
  }, [stackedOpen, onStackedOpenChange])

  const inlinePlaques = INLINE_PLAQUES[section]
  const normal = NORMAL_BLOCKS[section]
  // The cervical study leaves the scoliosis window out — the Kimmerle plaque takes its place.
  const showsScoliosis = section !== 'cervical'

  const addInlinePlaque = (plaque: InlinePlaque, variant: string): void => {
    onAddText(plaque.descriptions[variant])
    setOpenInline(null)
  }

  const addParavertebral = (variant: ParavertebralVariant): void => {
    onAddText(PARAVERTEBRAL_DESCRIPTIONS[variant])
    setParavertebralOpen(false)
  }

  return (
    <>
      <div className="flex flex-col gap-2">
        <button type="button" onClick={() => setProjectionsOpen(true)} className={buttonClassName}>
          Проекции
        </button>
        <button type="button" onClick={() => setColumnOpen(true)} className={buttonClassName}>
          Позвоночный столб
        </button>

        {showsScoliosis && (
          <button type="button" onClick={() => setScoliosisOpen(true)} className={buttonClassName}>
            Сколиоз
          </button>
        )}
        {inlinePlaques.map((plaque) => {
          const isOpen = openInline === plaque.caption

          return (
            <div key={plaque.caption} className="flex flex-col">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenInline(isOpen ? null : plaque.caption)}
                className={buttonClassName}
              >
                {plaque.caption}
              </button>
              <div
                aria-hidden={!isOpen}
                inert={!isOpen}
                className={`grid transition-all duration-200 ease-[cubic-bezier(0.2,0,0.2,1)] motion-reduce:transition-none ${
                  isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                }`}
              >
                <div className="overflow-hidden">
                  <div className="grid grid-cols-2 gap-2 pt-2">
                    {plaque.variants.map((variant) => (
                      <button
                        key={variant}
                        type="button"
                        onClick={() => addInlinePlaque(plaque, variant)}
                        className={narrowButtonClassName}
                      >
                        {variant}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )
        })}

        <button type="button" onClick={() => setDiscsOpen(true)} className={buttonClassName}>
          Межпозвонковые диски
        </button>
        <button type="button" onClick={() => setEndplatesOpen(true)} className={buttonClassName}>
          Замыкательные пластинки
        </button>
        <button type="button" onClick={() => setOsteophytesOpen(true)} className={buttonClassName}>
          Остеофиты
        </button>
        <button type="button" onClick={() => setListhesisOpen(true)} className={buttonClassName}>
          Листез
        </button>
        <div className="flex flex-col">
          <button
            type="button"
            aria-expanded={paravertebralOpen}
            onClick={() => setParavertebralOpen((open) => !open)}
            className={buttonClassName}
          >
            Паравертебральные ткани
          </button>
          <div
            aria-hidden={!paravertebralOpen}
            inert={!paravertebralOpen}
            className={`grid transition-all duration-200 ease-[cubic-bezier(0.2,0,0.2,1)] motion-reduce:transition-none ${
              paravertebralOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="overflow-hidden">
              <div className="grid grid-cols-2 gap-2 pt-2">
                {PARAVERTEBRAL_VARIANTS.map((variant) => (
                  <button
                    key={variant}
                    type="button"
                    onClick={() => addParavertebral(variant)}
                    className={narrowButtonClassName}
                  >
                    {variant}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <NormalDescriptionButton
          description={normal.description}
          diagnosis={normal.diagnosis}
          onAddText={onAddText}
          onSetDiagnosis={onSetDiagnosis}
        />
      </div>

      {projectionsOpen && (
        <SpineProjectionsModal
          section={section}
          onAddText={onAddText}
          onClose={() => setProjectionsOpen(false)}
        />
      )}

      {columnOpen && (
        <SpineColumnModal onAddText={onAddText} onClose={() => setColumnOpen(false)} />
      )}

      {discsOpen && (
        <SpineIntervertebralDiscsModal onAddText={onAddText} onClose={() => setDiscsOpen(false)} />
      )}

      {endplatesOpen && (
        <SpineEndplatesModal onAddText={onAddText} onClose={() => setEndplatesOpen(false)} />
      )}

      {osteophytesOpen && (
        <SpineOsteophytesModal onAddText={onAddText} onClose={() => setOsteophytesOpen(false)} />
      )}

      {scoliosisOpen && (
        <SpineScoliosisModal onAddText={onAddText} onClose={() => setScoliosisOpen(false)} />
      )}

      {listhesisOpen && (
        <SpineListhesisModal onAddText={onAddText} onClose={() => setListhesisOpen(false)} />
      )}
    </>
  )
}

export function CervicalSpineDescriptionPanel(
  props: SpineDescriptionPanelProps
): React.JSX.Element {
  return <SpineDescriptionPanel {...props} section="cervical" />
}

export function ThoracicSpineDescriptionPanel(
  props: SpineDescriptionPanelProps
): React.JSX.Element {
  return <SpineDescriptionPanel {...props} section="thoracic" />
}

export function ThoracolumbarSpineDescriptionPanel(
  props: SpineDescriptionPanelProps
): React.JSX.Element {
  return <SpineDescriptionPanel {...props} section="thoracolumbar" />
}
