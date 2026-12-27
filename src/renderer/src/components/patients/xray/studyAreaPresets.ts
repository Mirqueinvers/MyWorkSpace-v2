import { XRAY_CASSETTES, XRAY_STUDY_AREAS, XRAY_STUDY_COUNTS } from '@shared/ipc'

type StudyArea = (typeof XRAY_STUDY_AREAS)[number]
type Cassette = (typeof XRAY_CASSETTES)[number]
type StudyCount = (typeof XRAY_STUDY_COUNTS)[number]

export interface StudyAreaPreset {
  cassette: Cassette
  studyCount: StudyCount
  radiationDose: string
}

// The office's usual technique per area: choosing an area in the new-study form fills these three
// fields. The groups that stand for a whole limb or region (and the areas nobody preset) are left
// out on purpose — the form keeps what they already hold.
export const STUDY_AREA_PRESETS: Readonly<Partial<Record<StudyArea, StudyAreaPreset>>> = {
  Кисти: { cassette: '24х30', studyCount: 2, radiationDose: '0.01' },
  'Лучезапястные суставы': { cassette: '18х24', studyCount: 2, radiationDose: '0.01' },
  'Локтевые суставы': { cassette: '24х30', studyCount: 2, radiationDose: '0.01' },
  'Плечевые суставы': { cassette: '18х24', studyCount: 2, radiationDose: '0.2' },
  'Коленные суставы': { cassette: '30х40', studyCount: 2, radiationDose: '0.01' },
  'Голеностопные суставы': { cassette: '18х24', studyCount: 2, radiationDose: '0.01' },
  Стопы: { cassette: '24х30', studyCount: 2, radiationDose: '0.01' },
  'Пяточные кости': { cassette: '13х18', studyCount: 2, radiationDose: '0.01' },
  'Шейный отдел позвоночника': { cassette: '18х24', studyCount: 2, radiationDose: '0.33' },
  'Грудной отдел позвоночника': { cassette: '30х40', studyCount: 2, radiationDose: '1.16' },
  'Поясничный отдел позвоночника': { cassette: '30х40', studyCount: 2, radiationDose: '3.3' },
  'Органы грудной клетки': { cassette: '35х35', studyCount: 1, radiationDose: '0.15' },
  'Тазобедренные суставы': { cassette: '30х40', studyCount: 2, radiationDose: '1.5' },
  Ребра: { cassette: '35х35', studyCount: 1, radiationDose: '0.15' },
  Грудина: { cassette: '24х30', studyCount: 1, radiationDose: '0.33' },
  ППН: { cassette: '18х24', studyCount: 1, radiationDose: '0.11' },
  'Органы брюшной полости': { cassette: '35х35', studyCount: 1, radiationDose: '2.4' }
}

export function studyAreaPreset(area: string): StudyAreaPreset | null {
  return STUDY_AREA_PRESETS[area as StudyArea] ?? null
}
