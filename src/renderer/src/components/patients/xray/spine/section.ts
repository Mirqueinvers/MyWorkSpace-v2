import {
  THORACIC_VERTEBRAE,
  THORACOLUMBAR_VERTEBRAE,
  THORACOLUMBOSACRAL_VERTEBRAE,
  VERTEBRAE,
  type Vertebra
} from './vertebrae'

export type SpineSection = 'lumbar' | 'thoracic' | 'thoracolumbar'

interface SpineLevels {
  /** Levels listed by the «Позвоночный столб» plaque. */
  column: readonly Vertebra[]
  /** Levels a scoliosis curve spans. */
  scoliosis: readonly Vertebra[]
  /** Levels picked in the discs, endplates, osteophytes and listhesis windows. */
  picked: readonly Vertebra[]
}

// The picking schemes are slices of THORACOLUMBOSACRAL_VERTEBRAE, because the description builders
// read a picked level label through that full scheme by index.
export const SPINE_LEVELS: Record<SpineSection, SpineLevels> = {
  lumbar: {
    column: VERTEBRAE,
    scoliosis: THORACOLUMBAR_VERTEBRAE,
    picked: THORACOLUMBOSACRAL_VERTEBRAE
  },
  thoracic: {
    column: THORACIC_VERTEBRAE,
    scoliosis: THORACIC_VERTEBRAE,
    picked: THORACIC_VERTEBRAE
  },
  thoracolumbar: {
    column: THORACOLUMBAR_VERTEBRAE,
    scoliosis: THORACOLUMBAR_VERTEBRAE,
    picked: THORACOLUMBAR_VERTEBRAE
  }
}
