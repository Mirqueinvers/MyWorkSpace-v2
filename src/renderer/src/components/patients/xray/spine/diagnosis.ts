import type { SpineSection } from './section'
import { VERTEBRAE } from './vertebrae'

export const SPINE_OSTEOCHONDROSIS_GRADES = ['0', 'I', 'II', 'III', 'IV', 'V'] as const

export type SpineOsteochondrosisGrade = (typeof SPINE_OSTEOCHONDROSIS_GRADES)[number]

export const SPINE_LISTHESIS_OPTIONS = [
  'Антелистез',
  'Ретролистез',
  'Правосторонний латеролистез',
  'Левосторонний латеролистез'
] as const

export type SpineListhesisKind = (typeof SPINE_LISTHESIS_OPTIONS)[number]

export const SPINE_LISTHESIS_DEGREES = ['I', 'II', 'III', 'IV'] as const

export type SpineListhesisDegree = (typeof SPINE_LISTHESIS_DEGREES)[number]

export const SPINE_VERTEBRA_LABELS: readonly string[] = VERTEBRAE.map((vertebra) => vertebra.label)

/** Neighbouring bodies only, so a segment is one label pair: `L4–L5`. */
export const SPINE_SEGMENTS: readonly string[] = SPINE_VERTEBRA_LABELS.slice(0, -1).map(
  (label, index) => `${label}–${SPINE_VERTEBRA_LABELS[index + 1]}`
)

export const SPINE_SCOLIOSIS_SHAPES = ['С-образный', 'S-образный'] as const

export type SpineScoliosisShape = (typeof SPINE_SCOLIOSIS_SHAPES)[number]

export const SPINE_SCOLIOSIS_SIDES = ['Левосторонний', 'Правосторонний'] as const

export type SpineScoliosisSide = (typeof SPINE_SCOLIOSIS_SIDES)[number]

export interface SpineListhesisNote {
  kind: SpineListhesisKind | null
  vertebra: string | null
  degree: SpineListhesisDegree | null
}

export interface SpineSchmorlNote {
  from: string | null
  to: string | null
}

export interface SpineScoliosisNote {
  shape: SpineScoliosisShape | null
  side: SpineScoliosisSide | null
}

export interface SpineDiagnosis {
  osteochondrosis: SpineOsteochondrosisGrade
  spondylosis: boolean
  spondyloarthrosis: boolean
  listhesis: SpineListhesisNote
  instability: string | null
  schmorl: SpineSchmorlNote
  scoliosis: SpineScoliosisNote
}

export const SPINE_DIAGNOSIS_DEFAULT: SpineDiagnosis = {
  osteochondrosis: '0',
  spondylosis: false,
  spondyloarthrosis: false,
  listhesis: { kind: null, vertebra: null, degree: null },
  instability: null,
  schmorl: { from: null, to: null },
  scoliosis: { shape: null, side: null }
}

// The section being described names the department in the osteochondrosis clause and in the
// no-findings sentence; the wording repeats the one used by the description panel.
export const SPINE_DEPARTMENTS: Record<SpineSection, string> = {
  cervical: 'шейного отдела позвоночника',
  thoracic: 'грудного отдела позвоночника',
  thoracolumbar: 'грудного и поясничного отделов позвоночника',
  lumbar: 'поясничного отдела позвоночника'
}

const LISTHESIS_PHRASES: Record<SpineListhesisKind, string> = {
  Антелистез: 'антелистеза',
  Ретролистез: 'ретролистеза',
  'Правосторонний латеролистез': 'правостороннего латеролистеза',
  'Левосторонний латеролистез': 'левостороннего латеролистеза'
}

const SCOLIOSIS_SHAPE_PHRASES: Record<SpineScoliosisShape, string> = {
  'С-образный': 'С-образного',
  'S-образный': 'S-образного'
}

const SCOLIOSIS_SIDE_PHRASES: Record<SpineScoliosisSide, string> = {
  Левосторонний: 'левостороннего',
  Правосторонний: 'правостороннего'
}

const listhesisClause = ({ kind, vertebra, degree }: SpineListhesisNote): string | null => {
  if (kind === null || vertebra === null || degree === null) return null

  return `${LISTHESIS_PHRASES[kind]} ${vertebra} позвонка ${degree} степени (по Майердингу)`
}

const schmorlClause = ({ from, to }: SpineSchmorlNote): string | null => {
  if (from === null || to === null) return null

  return from === to
    ? `грыжи Шморля тела ${from} позвонка`
    : `грыж Шморля тел ${from}–${to} позвонков`
}

const scoliosisClause = ({ shape, side }: SpineScoliosisNote): string | null => {
  if (shape === null || side === null) return null

  return `${SCOLIOSIS_SHAPE_PHRASES[shape]} ${SCOLIOSIS_SIDE_PHRASES[side]} сколиоза`
}

export const spineDiagnosis = (diagnosis: SpineDiagnosis, section: SpineSection): string => {
  const { osteochondrosis, spondylosis, spondyloarthrosis, instability } = diagnosis
  const department = SPINE_DEPARTMENTS[section]

  const clauses = [
    osteochondrosis === '0' ? null : `остеохондроза ${department} ${osteochondrosis} степени`,
    spondylosis ? 'деформирующего спондилеза' : null,
    spondyloarthrosis ? 'спондилоартроза' : null,
    listhesisClause(diagnosis.listhesis),
    instability === null ? null : `функциональной нестабильности в сегменте ${instability}`,
    schmorlClause(diagnosis.schmorl),
    scoliosisClause(diagnosis.scoliosis)
  ].filter((clause): clause is string => clause !== null)

  return clauses.length === 0
    ? `Рентгенологических признаков патологических изменений ${department} не выявлено.`
    : `Рентгенологические признаки ${clauses.join('; ')}.`
}
