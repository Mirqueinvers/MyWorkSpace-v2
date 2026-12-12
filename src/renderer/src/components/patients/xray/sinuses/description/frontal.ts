export const FRONTAL_SINUS_CATARRHAL_FORMS = ['Обычный', 'Субтотальный'] as const

export type FrontalSinusCatarrhalForm = (typeof FRONTAL_SINUS_CATARRHAL_FORMS)[number]

export const FRONTAL_SINUS_EXUDATIVE_LEVELS = ['1/3', '1/2', '2/3'] as const

export type FrontalSinusExudativeLevel = (typeof FRONTAL_SINUS_EXUDATIVE_LEVELS)[number]

/**
 * What one frontal sinus is marked with: catarrh by its form, an exudate by the level it fills, or an
 * anomaly — a sinus that never grew to its size and one that never formed at all. The file repeats
 * the structure of the maxillary one on purpose, so the wording of either pair is edited on its own.
 */
export type FrontalSinusMark =
  | { kind: 'Катаральный'; form: FrontalSinusCatarrhalForm }
  | { kind: 'Экссудативный'; level: FrontalSinusExudativeLevel }
  | { kind: 'Гипоплазия' }
  | { kind: 'Аплазия' }

/** The mark as one line: the marker's name for screen readers, and later its sentence. */
export const frontalSinusMarkLabel = (mark: FrontalSinusMark): string => {
  switch (mark.kind) {
    case 'Катаральный':
      return `Катаральный: ${mark.form}`
    case 'Экссудативный':
      return `Экссудативный: ${mark.level}`
    case 'Гипоплазия':
    case 'Аплазия':
      return mark.kind
  }
}

export const FRONTAL_SINUS_SIDES = ['right', 'left'] as const

export type FrontalSinusSide = (typeof FRONTAL_SINUS_SIDES)[number]

/** What the window holds: the mark of each sinus, or null while that sinus is unmarked. */
export type FrontalSinusMarks = Record<FrontalSinusSide, FrontalSinusMark | null>

const FRONTAL_SINUS_SIDE_ADJECTIVES: Record<FrontalSinusSide, string> = {
  right: 'Правая',
  left: 'Левая'
}

/** A sinus with nothing marked on it is a normal one, and is dictated as such. */
const NORMAL_FINDINGS =
  'обычной формы и размеров, пневматизация не снижена, слизистая не утолщена, костные стенки не изменены.'

interface MarkWording {
  /** The findings after «Правая/Левая лобная пазуха: ». */
  unilateral: string
  /** The whole sentence standing in for two sinuses carrying the same mark. */
  bilateral: string
}

/** A pair with nothing marked on it is dictated as one normal sentence, like any other equal pair. */
const NORMAL_WORDING: MarkWording = {
  unilateral: NORMAL_FINDINGS,
  bilateral: `Лобные пазухи: ${NORMAL_FINDINGS}`
}

const CATARRH_WORDINGS: Record<FrontalSinusCatarrhalForm, MarkWording> = {
  Обычный: {
    unilateral:
      'обычной формы и размеров, пневматизация неравномерно снижена за счет пристеночного ' +
      'утолщения слизистой оболочки с волнистым внутренним контуром. Горизонтальный уровень ' +
      'жидкости не определяется. Костные стенки четкие, ровные.',
    bilateral:
      'Лобные пазухи: обычной формы и размеров, пневматизация их неравномерно снижена за счет ' +
      'пристеночного утолщения слизистой оболочки с волнистым внутренним контуром. Горизонтальных ' +
      'уровней жидкости не определяется. Костные стенки пазух четкие, ровные.'
  },
  Субтотальный: {
    unilateral:
      'пневматизация субтотально снижена за счет выраженного отека пристеночной слизистой ' +
      'оболочки (остаточная воздушность определяется в верхних отделах), четкого горизонтального ' +
      'уровня жидкости не выявлено.',
    bilateral:
      'Лобные пазухи: пневматизация субтотально снижена с обеих сторон за счет выраженного отека ' +
      'пристеночной слизистой оболочки (остаточная воздушность определяется в верхних отделах), ' +
      'четкого горизонтального уровня жидкости не выявлено.'
  }
}

const HYPOPLASIA_WORDING: MarkWording = {
  unilateral:
    'уменьшена в размерах за счет недоразвития, пневматизация снижена равномерно за счет малого объема пазухи, без признаков пристеночного отека. Костные стенки четкие, ' +
    'ровные, без признаков деструкции.',
  bilateral:
    'Лобные пазухи: уменьшены в размерах с обеих сторон за счет недоразвития, пневматизация ' +
    'равномерно снижена за счет малого объема пазух, без признаков пристеночного отека. Костные стенки пазух четкие, ровные, без признаков деструкции.'
}

const APLASIA_WORDING: MarkWording = {
  unilateral: 'не определяется — пазуха не сформирована (аплазия).',
  bilateral: 'Лобные пазухи: не определяются с обеих сторон — пазухи не сформированы (аплазия).'
}

/** How much of the sinus the fluid fills, the way the dictation names it. */
const EXUDATIVE_LEVEL_PHRASES: Record<FrontalSinusExudativeLevel, string> = {
  '1/3': 'нижней трети',
  '1/2': 'средней трети',
  '2/3': 'верхней трети'
}

// The exudate is the only mark whose text names the level, and its bilateral sentence names the level
// of each sinus, so its wording is built rather than stored.
const exudativeFindings = (level: FrontalSinusExudativeLevel): string =>
  'обычной формы и размеров. В нижних отделах пазухи определяется интенсивное гомогенное ' +
  'снижение пневматизации с четким горизонтальным уровнем жидкости до ' +
  `${EXUDATIVE_LEVEL_PHRASES[level]} объема пазухи (на фоне умеренного пристеночного утолщения ` +
  'слизистой оболочки). Костные стенки пазухи четкие, ровные, без признаков деструкции.'

const exudativeBilateral = (
  right: FrontalSinusExudativeLevel,
  left: FrontalSinusExudativeLevel
): string =>
  'Лобные пазухи: обычной формы и размеров. В обеих лобных пазухах определяется интенсивное ' +
  'гомогенное снижение пневматизации с четкими горизонтальными уровнями жидкости: справа до ' +
  `${EXUDATIVE_LEVEL_PHRASES[right]} пазухи, слева — до ${EXUDATIVE_LEVEL_PHRASES[left]} пазухи ` +
  '(на фоне пристеночного утолщения слизистой оболочки обеих пазух). Костные стенки пазух ' +
  'четкие, ровные, без признаков деструкции.'

/** The findings for one sinus: those of its own mark, or «normal» while it is unmarked. */
const sinusFindings = (mark: FrontalSinusMark | null): string => {
  if (mark === null) return NORMAL_WORDING.unilateral
  switch (mark.kind) {
    case 'Катаральный':
      return CATARRH_WORDINGS[mark.form].unilateral
    case 'Экссудативный':
      return exudativeFindings(mark.level)
    case 'Гипоплазия':
      return HYPOPLASIA_WORDING.unilateral
    case 'Аплазия':
      return APLASIA_WORDING.unilateral
  }
}

/**
 * The sentence for two sinuses dictated together, or null when each needs a line of its own. The
 * exudate always reads as one sentence, since it names the level of both sinuses in it.
 */
const bilateralDescription = (marks: FrontalSinusMarks): string | null => {
  const { right, left } = marks

  if (right === null && left === null) return NORMAL_WORDING.bilateral

  if (right?.kind === 'Экссудативный' && left?.kind === 'Экссудативный') {
    return exudativeBilateral(right.level, left.level)
  }
  if (right?.kind === 'Катаральный' && left?.kind === 'Катаральный' && right.form === left.form) {
    return CATARRH_WORDINGS[right.form].bilateral
  }
  if (right?.kind === 'Гипоплазия' && left?.kind === 'Гипоплазия') {
    return HYPOPLASIA_WORDING.bilateral
  }
  if (right?.kind === 'Аплазия' && left?.kind === 'Аплазия') return APLASIA_WORDING.bilateral

  return null
}

/**
 * The description of what is marked, the right sinus first and each sinus on a line of its own —
 * except for the pairs dictated as one sentence, where the findings of both sinuses are usually read
 * together.
 */
export function frontalSinusDescription(marks: FrontalSinusMarks): string {
  const bilateral = bilateralDescription(marks)
  if (bilateral !== null) return bilateral

  return FRONTAL_SINUS_SIDES.map(
    (side) => `${FRONTAL_SINUS_SIDE_ADJECTIVES[side]} лобная пазуха: ${sinusFindings(marks[side])}`
  ).join('\n')
}
