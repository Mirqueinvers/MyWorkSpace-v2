import { joinRussianList, upperFirstLetter, type HipJointSpaceSide } from './jointSpace'

export const HIP_OSTEOPHYTE_SIZES = [
  'Начальные (до 1 мм)',
  'Мелкие (1-2 мм)',
  'Умеренные (2-3 мм)',
  'Крупные (3-5 мм)',
  'Массивные (5+ мм)'
] as const

export type HipOsteophyteSize = (typeof HIP_OSTEOPHYTE_SIZES)[number]

export type HipOsteophyteMargin =
  'roofMargin' | 'headUpperLateral' | 'headLowerMedial' | 'acetabulumLowerMedial'

export type HipOsteophytePointId =
  | 'rightRoofMargin'
  | 'rightHeadUpperLateral'
  | 'rightHeadLowerMedial'
  | 'rightAcetabulumLowerMedial'
  | 'leftRoofMargin'
  | 'leftHeadUpperLateral'
  | 'leftHeadLowerMedial'
  | 'leftAcetabulumLowerMedial'

export type HipOsteophyteMarks = Record<HipOsteophytePointId, HipOsteophyteSize | null>

export interface HipOsteophytePointPlace {
  joint: HipJointSpaceSide
  margin: HipOsteophyteMargin
}

export interface HipOsteophyteNote extends HipOsteophytePointPlace {
  description: HipOsteophyteSize
}

export const HIP_OSTEOPHYTE_POINT_PLACES: Record<HipOsteophytePointId, HipOsteophytePointPlace> = {
  rightRoofMargin: { joint: 'right', margin: 'roofMargin' },
  rightHeadUpperLateral: { joint: 'right', margin: 'headUpperLateral' },
  rightHeadLowerMedial: { joint: 'right', margin: 'headLowerMedial' },
  rightAcetabulumLowerMedial: { joint: 'right', margin: 'acetabulumLowerMedial' },
  leftRoofMargin: { joint: 'left', margin: 'roofMargin' },
  leftHeadUpperLateral: { joint: 'left', margin: 'headUpperLateral' },
  leftHeadLowerMedial: { joint: 'left', margin: 'headLowerMedial' },
  leftAcetabulumLowerMedial: { joint: 'left', margin: 'acetabulumLowerMedial' }
}

export const HIP_OSTEOPHYTE_POINT_IDS: readonly HipOsteophytePointId[] = [
  'rightRoofMargin',
  'rightHeadUpperLateral',
  'rightHeadLowerMedial',
  'rightAcetabulumLowerMedial',
  'leftRoofMargin',
  'leftHeadUpperLateral',
  'leftHeadLowerMedial',
  'leftAcetabulumLowerMedial'
]

interface HipOsteophyteSizePhrase {
  singular: string
  plural: string
}

const HIP_OSTEOPHYTE_SIZE_PHRASES: Record<HipOsteophyteSize, HipOsteophyteSizePhrase> = {
  'Начальные (до 1 мм)': {
    singular: 'начальное краевое костное разрастание в виде мелкого заострения (до 1 мм)',
    plural: 'начальные краевые костные разрастания в виде мелких заострений краев (до 1 мм)'
  },
  'Мелкие (1-2 мм)': {
    singular: 'мелкий краевой остеофит линейной формы размером 1–2 мм',
    plural: 'мелкие краевые остеофиты линейной формы размером 1–2 мм'
  },
  'Умеренные (2-3 мм)': {
    singular: 'умеренно выраженный краевой остеофит размером 2–3 мм',
    plural: 'умеренно выраженные краевые остеофиты размером 2–3 мм'
  },
  'Крупные (3-5 мм)': {
    singular: 'крупный деформирующий краевой остеофит клювовидной формы размером 3–5 мм',
    plural: 'крупные деформирующие краевые остеофиты клювовидной формы размером 3–5 мм'
  },
  'Массивные (5+ мм)': {
    singular:
      'массивное грубое костное разрастание размером более 5 мм, ' +
      'значительно деформирующее контур сустава',
    plural:
      'массивные грубые костные разрастания размером более 5 мм, ' +
      'значительно деформирующие контуры сустава'
  }
}

const HIP_OSTEOPHYTE_SIZE_EXTENTS: Record<HipOsteophyteSize, string> = {
  'Начальные (до 1 мм)': 'до 1 мм',
  'Мелкие (1-2 мм)': '1–2 мм',
  'Умеренные (2-3 мм)': '2–3 мм',
  'Крупные (3-5 мм)': '3–5 мм',
  'Массивные (5+ мм)': 'более 5 мм'
}

const HIP_OSTEOPHYTE_MARGIN_ORDER: readonly HipOsteophyteMargin[] = [
  'roofMargin',
  'headUpperLateral',
  'headLowerMedial',
  'acetabulumLowerMedial'
]

const HIP_OSTEOPHYTE_JOINTS: readonly HipJointSpaceSide[] = ['right', 'left']

type HipOsteophyteNameForm = 'genitive' | 'prepositional'

interface HipOsteophyteMarginName {
  one: string
  many: string
}

const HIP_OSTEOPHYTE_MARGIN_NAMES: Record<
  HipOsteophyteMargin,
  Record<HipOsteophyteNameForm, HipOsteophyteMarginName>
> = {
  roofMargin: {
    genitive: { one: 'крыши вертлужной впадины', many: 'крыш вертлужных впадин' },
    prepositional: { one: 'крыше вертлужной впадины', many: 'крышах вертлужных впадин' }
  },
  headUpperLateral: {
    genitive: {
      one: 'верхне-латерального отдела головки',
      many: 'верхне-латеральных отделов головок'
    },
    prepositional: {
      one: 'верхне-латеральном отделе головки',
      many: 'верхне-латеральных отделах головок'
    }
  },
  headLowerMedial: {
    genitive: {
      one: 'нижне-медиального отдела головки',
      many: 'нижне-медиальных отделов головок'
    },
    prepositional: {
      one: 'нижне-медиальном отделе головки',
      many: 'нижне-медиальных отделах головок'
    }
  },
  acetabulumLowerMedial: {
    genitive: {
      one: 'нижне-медиального отдела вертлужной впадины',
      many: 'нижне-медиальных отделов вертлужных впадин'
    },
    prepositional: {
      one: 'нижне-медиальном отделе вертлужной впадины',
      many: 'нижне-медиальных отделах вертлужных впадин'
    }
  }
}

type HipOsteophyteBone = 'joint' | 'femur'

const HIP_OSTEOPHYTE_BONES: Record<HipOsteophyteMargin, HipOsteophyteBone> = {
  roofMargin: 'joint',
  headUpperLateral: 'femur',
  headLowerMedial: 'femur',
  acetabulumLowerMedial: 'joint'
}

const HIP_OSTEOPHYTE_ONE_JOINT_BONES: Record<
  HipOsteophyteBone,
  Record<HipJointSpaceSide, string>
> = {
  joint: { right: 'правого тазобедренного сустава', left: 'левого тазобедренного сустава' },
  femur: { right: 'правой бедренной кости', left: 'левой бедренной кости' }
}

const HIP_OSTEOPHYTE_BOTH_JOINTS_BONES: Record<HipOsteophyteBone, string> = {
  joint: 'обоих тазобедренных суставов',
  femur: 'обеих бедренных костей'
}

// The same margin marked on both joints is worded once, in the plural ("крыш вертлужных впадин
// обоих суставов") — the mirrored condyles of the knee description behave the same way.
const hipOsteophyteNames = (
  notes: readonly HipOsteophyteNote[],
  form: HipOsteophyteNameForm
): string[] => {
  const names: string[] = []

  for (const margin of HIP_OSTEOPHYTE_MARGIN_ORDER) {
    const described = notes.filter((note) => note.margin === margin)
    if (described.length === 0) continue

    const forms = HIP_OSTEOPHYTE_MARGIN_NAMES[margin][form]
    const bone = HIP_OSTEOPHYTE_BONES[margin]
    const mirrored = HIP_OSTEOPHYTE_JOINTS.every((joint) =>
      described.some((note) => note.joint === joint)
    )

    if (mirrored) {
      names.push(`${forms.many} ${HIP_OSTEOPHYTE_BOTH_JOINTS_BONES[bone]}`)
      continue
    }

    for (const joint of HIP_OSTEOPHYTE_JOINTS) {
      if (!described.some((note) => note.joint === joint)) continue
      names.push(`${forms.one} ${HIP_OSTEOPHYTE_ONE_JOINT_BONES[bone][joint]}`)
    }
  }

  return names
}

export function hipOsteophytesDescription(notes: readonly HipOsteophyteNote[]): string {
  if (notes.length === 0) return ''

  const sentences: string[] = []
  const sizes = HIP_OSTEOPHYTE_SIZES.filter((size) =>
    notes.some((note) => note.description === size)
  )

  if (sizes.length > 2) {
    const worst = sizes[sizes.length - 1]
    const places = joinRussianList(
      hipOsteophyteNames(
        notes.filter((note) => note.description === worst),
        'prepositional'
      )
    )
    sentences.push(
      `По краям ${hipOsteophyteNames(notes, 'genitive').join(', ')} определяются множественные ` +
        `остеофиты различного размера, наиболее выраженные в ${places} ` +
        `(${HIP_OSTEOPHYTE_SIZE_EXTENTS[worst]}).`
    )
  } else {
    for (const size of sizes) {
      const described = notes.filter((note) => note.description === size)
      const phrase = HIP_OSTEOPHYTE_SIZE_PHRASES[size]
      const names = joinRussianList(hipOsteophyteNames(described, 'genitive'))
      sentences.push(
        `${upperFirstLetter(
          described.length === 1
            ? `по краю суставной поверхности ${names} определяется ${phrase.singular}`
            : `по краям суставных поверхностей ${names} визуализируются ${phrase.plural}`
        )}.`
      )
    }
  }

  return sentences.join(' ')
}
