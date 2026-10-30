import {
  JOINT_SPACE_JOINTS,
  JOINT_SURFACE_JOINTS,
  lowerFirstLetter,
  type JointSpacePointPlace
} from './common'
import { JOINT_SPACE_NARROWING_DEGREES } from './jointSpace'
import {
  JOINT_SURFACE_SCLEROSIS_DEGREES,
  SURFACE_SCLEROSIS_DESCRIPTIONS,
  type SurfaceSclerosisDescription
} from './jointSurfaces'
import { OSTEOPHYTE_SIZE_EXTENTS, OSTEOPHYTE_SIZES, type OsteophyteSize } from './osteophytes'

export type PatellaPole = 'upper' | 'lower'

export interface PatellaOsteophytePointPlace {
  joint: JointSpacePointPlace['joint']
  pole: PatellaPole
}

export interface PatellaOsteophyteNote extends PatellaOsteophytePointPlace {
  description: OsteophyteSize
}

const PATELLA_POLES: readonly PatellaPole[] = ['upper', 'lower']

const PATELLA_POLE_GENITIVES: Record<PatellaPole, string> = {
  upper: 'верхнего',
  lower: 'нижнего'
}

const PATELLA_POLE_PLURAL_GENITIVES: Record<PatellaPole, string> = {
  upper: 'верхних',
  lower: 'нижних'
}

const PATELLA_JOINT_GENITIVES: Record<JointSpacePointPlace['joint'], string> = {
  left: 'левого',
  right: 'правого'
}

export function patellaOsteophyteDescription(notes: readonly PatellaOsteophyteNote[]): string {
  if (notes.length === 0) return ''

  const sentences: string[] = []
  const sizes = OSTEOPHYTE_SIZES.filter((size) => notes.some((note) => note.description === size))

  for (const size of sizes) {
    const described = notes.filter((note) => note.description === size)
    const joints = JOINT_SURFACE_JOINTS.filter((joint) =>
      described.some((note) => note.joint === joint)
    )
    const poles = PATELLA_POLES.filter((pole) => described.some((note) => note.pole === pole))

    const mirrored = joints.length > 1
    const twoPoles = mirrored || poles.length > 1
    const forms = mirrored ? PATELLA_POLE_PLURAL_GENITIVES : PATELLA_POLE_GENITIVES
    const polesLabel = poles.map((pole) => forms[pole]).join(' и ')
    const subject = mirrored
      ? 'Контуры обоих надколенников'
      : `Контур ${PATELLA_JOINT_GENITIVES[joints[0]]} надколенника`

    sentences.push(
      `${subject} в области ${polesLabel} ${twoPoles ? 'полюсов' : 'полюса'} ` +
        `${mirrored ? 'деформированы' : 'деформирован'} краевыми остеофитами ` +
        `размерами ${OSTEOPHYTE_SIZE_EXTENTS[size]}.`
    )
  }

  return sentences.join(' ')
}

export interface PatellaJointSpaceNote {
  joint: JointSpacePointPlace['joint']
  description: string
}

export function patellaJointSpaceDescription(notes: readonly PatellaJointSpaceNote[]): string {
  if (notes.length === 0) return ''

  const descriptionOf = (joint: JointSpacePointPlace['joint']): string | null =>
    notes.find((note) => note.joint === joint)?.description ?? null

  const left = descriptionOf('left')
  const sharedDegree =
    left !== null && left === descriptionOf('right')
      ? JOINT_SPACE_NARROWING_DEGREES[left]
      : undefined

  if (sharedDegree !== undefined) {
    return `Суставные щели обоих надколенников ${sharedDegree} сужены.`
  }

  const described = JOINT_SPACE_JOINTS.filter((joint) => descriptionOf(joint) !== null)
  const untouched = JOINT_SPACE_JOINTS.filter((joint) => descriptionOf(joint) === null)

  return [...described, ...untouched]
    .map((joint) => {
      const subject = `Суставная щель ${PATELLA_JOINT_GENITIVES[joint]} надколенника`
      const description = descriptionOf(joint)
      return description === null
        ? `${subject} не сужена.`
        : `${subject} ${lowerFirstLetter(description)}.`
    })
    .join(' ')
}

export interface PatellaJointSurfaceNote {
  joint: JointSpacePointPlace['joint']
  description: SurfaceSclerosisDescription
}

const PATELLA_SURFACE_SCOPES: Record<JointSpacePointPlace['joint'], string> = {
  left: 'суставной поверхности левого надколенника',
  right: 'суставной поверхности правого надколенника'
}

const PATELLA_SURFACES_SCOPE = 'суставных поверхностей обоих надколенников'

const patellaSurfaceScope = (joints: readonly JointSpacePointPlace['joint'][]): string =>
  joints.length > 1 ? PATELLA_SURFACES_SCOPE : PATELLA_SURFACE_SCOPES[joints[0]]

export function patellaJointSurfaceDescription(notes: readonly PatellaJointSurfaceNote[]): string {
  if (notes.length === 0) return ''

  const sentences: string[] = []

  for (const description of SURFACE_SCLEROSIS_DESCRIPTIONS) {
    const joints = JOINT_SURFACE_JOINTS.filter((joint) =>
      notes.some((note) => note.joint === joint && note.description === description)
    )
    if (joints.length === 0) continue

    const degree = JOINT_SURFACE_SCLEROSIS_DEGREES[description] ?? lowerFirstLetter(description)
    sentences.push(
      `Отмечается ${degree} субхондральный склероз замыкательных пластинок ` +
        `${patellaSurfaceScope(joints)}.`
    )
  }

  const untouched = JOINT_SURFACE_JOINTS.filter(
    (joint) => !notes.some((note) => note.joint === joint)
  )
  if (untouched.length > 0) {
    sentences.push(`Замыкательные пластинки ${patellaSurfaceScope(untouched)} не изменены.`)
  }

  return sentences.join(' ')
}
