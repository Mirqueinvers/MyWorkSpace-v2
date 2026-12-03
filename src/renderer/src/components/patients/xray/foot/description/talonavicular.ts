import {
  FOOT_FIRST_MTP_JOINT_SPACE_OPTIONS,
  type FootFirstMtpJointSpaceGrade,
  type FootFirstMtpJointSurfaceGrade
} from './firstMtp'

export const TALONAVICULAR_JOINT_SPACE_OPTIONS = FOOT_FIRST_MTP_JOINT_SPACE_OPTIONS

export type TalonavicularJointSpaceGrade = FootFirstMtpJointSpaceGrade

/** The talonavicular joint is read without the erosions the first MTP group offers. */
export const TALONAVICULAR_SURFACE_OPTIONS = [
  'Незначительно',
  'Умеренно',
  'Выраженно'
] as const satisfies readonly FootFirstMtpJointSurfaceGrade[]

export type TalonavicularSurfaceGrade = (typeof TALONAVICULAR_SURFACE_OPTIONS)[number]

export const TALONAVICULAR_OSTEOPHYTE_OPTIONS = ['Мелкие', 'Умеренные', 'Массивные'] as const

export type TalonavicularOsteophyteSize = (typeof TALONAVICULAR_OSTEOPHYTE_OPTIONS)[number]

export interface TalonavicularNotes {
  jointSpace: TalonavicularJointSpaceGrade | null
  surfaces: TalonavicularSurfaceGrade | null
  osteophytes: TalonavicularOsteophyteSize | null
}
