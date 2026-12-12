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
  'пневматизация не снижена, слизистая не утолщена, костные стенки не изменены.'

interface CatarrhWording {
  /** The findings after «Правая/Левая верхнечелюстная пазуха: ». */
  unilateral: string
  /** The whole sentence standing in for two sinuses carrying the same mark. */
  bilateral: string
}

const CATARRH_WORDINGS: Record<MaxillarySinusCatarrhalForm, CatarrhWording> = {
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

const catarrhWording = (mark: MaxillarySinusMark | null): CatarrhWording | null =>
  mark?.kind === 'Катаральный' ? CATARRH_WORDINGS[mark.form] : null

/** A sinus is worded when nothing is marked on it, or when its mark has a sentence of its own. */
const isWorded = (mark: MaxillarySinusMark | null): boolean =>
  mark === null || catarrhWording(mark) !== null

const sinusDescription = (side: MaxillarySinusSide, mark: MaxillarySinusMark | null): string =>
  `${MAXILLARY_SINUS_SIDE_ADJECTIVES[side]} верхнечелюстная пазуха: ` +
  (catarrhWording(mark)?.unilateral ?? NORMAL_FINDINGS)

/**
 * The description of what is marked, the right sinus first and each sinus on a line of its own. Two
 * sinuses carrying the same mark share one sentence — that is how the findings are usually dictated;
 * otherwise each gets its own, and an unmarked one is described as normal. A mark is written only while
 * it has a wording of its own: otherwise the result stays empty, because a description that silently
 * drops the cyst of the other sinus would read as the whole picture.
 */
export function maxillarySinusDescription(marks: MaxillarySinusMarks): string {
  if (!MAXILLARY_SINUS_SIDES.every((side) => isWorded(marks[side]))) return ''

  const right = catarrhWording(marks.right)
  if (right !== null && right === catarrhWording(marks.left)) return right.bilateral

  return MAXILLARY_SINUS_SIDES.map((side) => sinusDescription(side, marks[side])).join('\n')
}
