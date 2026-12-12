export const MAXILLARY_SINUS_CATARRHAL_FORMS = ['Обычный', 'Субтотальный'] as const

export type MaxillarySinusCatarrhalForm = (typeof MAXILLARY_SINUS_CATARRHAL_FORMS)[number]

export const MAXILLARY_SINUS_EXUDATIVE_LEVELS = ['1/3', '1/2', '2/3'] as const

export type MaxillarySinusExudativeLevel = (typeof MAXILLARY_SINUS_EXUDATIVE_LEVELS)[number]

/**
 * What one maxillary sinus is marked with: catarrh by its form, an exudate by the level it fills, or
 * a cyst. The groups are what the picture's list draws a contour around, so a mark keeps its group
 * instead of being a bare «Обычный» that the added description could not classify.
 */
export type MaxillarySinusMark =
  | { kind: 'Катаральный'; form: MaxillarySinusCatarrhalForm }
  | { kind: 'Экссудативный'; level: MaxillarySinusExudativeLevel }
  | { kind: 'Киста' }

/** The mark as one line: the marker's name for screen readers, and later its sentence. */
export const maxillarySinusMarkLabel = (mark: MaxillarySinusMark): string => {
  switch (mark.kind) {
    case 'Катаральный':
      return `Катаральный: ${mark.form}`
    case 'Экссудативный':
      return `Экссудативный: ${mark.level}`
    case 'Киста':
      return mark.kind
  }
}

export const MAXILLARY_SINUS_SIDES = ['right', 'left'] as const

export type MaxillarySinusSide = (typeof MAXILLARY_SINUS_SIDES)[number]

/** What the window holds: the mark of each sinus, or null while that sinus is unmarked. */
export type MaxillarySinusMarks = Record<MaxillarySinusSide, MaxillarySinusMark | null>

const MAXILLARY_SINUS_SIDE_ADJECTIVES: Record<MaxillarySinusSide, string> = {
  right: 'Правая',
  left: 'Левая'
}

/** A sinus with nothing marked on it is a normal one, and is dictated as such. */
const NORMAL_FINDINGS =
  'обычной формы и размеров, пневматизация не снижена, слизистая не утолщена, костные стенки не изменены.'

interface MarkWording {
  /** The findings after «Правая/Левая верхнечелюстная пазуха: ». */
  unilateral: string
  /** The whole sentence standing in for two sinuses carrying the same mark. */
  bilateral: string
}

/** A pair with nothing marked on it is dictated as one normal sentence, like any other equal pair. */
const NORMAL_WORDING: MarkWording = {
  unilateral: NORMAL_FINDINGS,
  bilateral: `Верхнечелюстные пазухи: ${NORMAL_FINDINGS}`
}

const CATARRH_WORDINGS: Record<MaxillarySinusCatarrhalForm, MarkWording> = {
  Обычный: {
    unilateral:
      'обычной формы и размеров, пневматизация неравномерно снижена за счет пристеночного ' +
      'утолщения слизистой оболочки с волнистым внутренним контуром. Горизонтальный уровень ' +
      'жидкости не определяется. Костные стенки четкие, ровные.',
    bilateral:
      'Верхнечелюстные пазухи: обычной формы и размеров, пневматизация их неравномерно снижена ' +
      'за счет пристеночного утолщения слизистой оболочки с волнистым внутренним контуром. ' +
      'Горизонтальных уровеней жидкости не определяется. Костные стенки пазух четкие, ровные.'
  },
  Субтотальный: {
    unilateral:
      'пневматизация субтотально снижена за счет выраженного отека пристеночной слизистой ' +
      'оболочки (остаточная воздушность определяется в верхних отделах), четкого горизонтального ' +
      'уровня жидкости не выявлено.',
    bilateral:
      'Верхнечелюстные пазухи: пневматизация субтотально снижена с обеих сторон за счет ' +
      'выраженного отека пристеночной слизистой оболочки (остаточная воздушность определяется ' +
      'в верхних отделах), четкого горизонтального уровня жидкости не выявлено.'
  }
}

const CYST_WORDING: MarkWording = {
  unilateral:
    'обычной формы и размеров. В нижних отделах пазухи определяется округлое гомогенное ' +
    'пристеночное затемнение с четким, ровным, выпуклым верхним контуром. Пневматизация ' +
    'остальных отделов пазухи не снижена. Костные стенки четкие, ровные.',
  bilateral:
    'Верхнечелюстные пазухи: обычной формы и размеров. В нижних отделах обеих верхнечелюстных ' +
    'пазух определяются округлые гомогенные пристеночные затемнения с четкими, ровными, ' +
    'выпуклыми верхними контурами. Пневматизация остальных отделов пазух не снижена. Костные ' +
    'стенки пазух четкие, ровные.'
}

/** How much of the sinus the fluid fills, the way the dictation names it. */
const EXUDATIVE_LEVEL_PHRASES: Record<MaxillarySinusExudativeLevel, string> = {
  '1/3': 'нижней трети',
  '1/2': 'средней трети',
  '2/3': 'верхней трети'
}

// The exudate is the only mark whose text names the level, and its bilateral sentence names the level
// of each sinus, so its wording is built rather than stored.
const exudativeFindings = (level: MaxillarySinusExudativeLevel): string =>
  'обычной формы и размеров. В нижних отделах пазухи определяется интенсивное гомогенное ' +
  'снижение пневматизации с четким горизонтальным уровнем жидкости до ' +
  `${EXUDATIVE_LEVEL_PHRASES[level]} объема пазухи (на фоне умеренного пристеночного утолщения ` +
  'слизистой оболочки). Костные стенки пазухи четкие, ровные, без признаков деструкции.'

const exudativeBilateral = (
  right: MaxillarySinusExudativeLevel,
  left: MaxillarySinusExudativeLevel
): string =>
  'Верхнечелюстные пазухи: обычной формы и размеров. В обеих верхнечелюстных пазухах ' +
  'определяется интенсивное гомогенное снижение пневматизации с четкими горизонтальными ' +
  `уровнями жидкости: справа до ${EXUDATIVE_LEVEL_PHRASES[right]} пазухи, слева — до ` +
  `${EXUDATIVE_LEVEL_PHRASES[left]} пазухи (на фоне пристеночного утолщения слизистой оболочки ` +
  'обеих пазух). Костные стенки пазух четкие, ровные, без признаков деструкции.'

/** The findings for one sinus: those of its own mark, or «normal» while it is unmarked. */
const sinusFindings = (mark: MaxillarySinusMark | null): string => {
  if (mark === null) return NORMAL_WORDING.unilateral
  switch (mark.kind) {
    case 'Катаральный':
      return CATARRH_WORDINGS[mark.form].unilateral
    case 'Экссудативный':
      return exudativeFindings(mark.level)
    case 'Киста':
      return CYST_WORDING.unilateral
  }
}

/**
 * The sentence for two sinuses dictated together, or null when each needs a line of its own. The
 * exudate always reads as one sentence, since it names the level of both sinuses in it.
 */
const bilateralDescription = (marks: MaxillarySinusMarks): string | null => {
  const { right, left } = marks

  if (right === null && left === null) return NORMAL_WORDING.bilateral

  if (right?.kind === 'Экссудативный' && left?.kind === 'Экссудативный') {
    return exudativeBilateral(right.level, left.level)
  }
  if (right?.kind === 'Катаральный' && left?.kind === 'Катаральный' && right.form === left.form) {
    return CATARRH_WORDINGS[right.form].bilateral
  }
  if (right?.kind === 'Киста' && left?.kind === 'Киста') return CYST_WORDING.bilateral

  return null
}

/**
 * The description of what is marked, the right sinus first and each sinus on a line of its own — except
 * for the pairs dictated as one sentence, where the findings of both sinuses are usually read together.
 */
export function maxillarySinusDescription(marks: MaxillarySinusMarks): string {
  const bilateral = bilateralDescription(marks)
  if (bilateral !== null) return bilateral

  return MAXILLARY_SINUS_SIDES.map(
    (side) =>
      `${MAXILLARY_SINUS_SIDE_ADJECTIVES[side]} верхнечелюстная пазуха: ${sinusFindings(marks[side])}`
  ).join('\n')
}
