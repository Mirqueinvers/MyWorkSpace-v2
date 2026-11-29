const FOOT_NORMAL_PHRASE = [
  'На представленных рентгенограммах обеих стоп костно-деструктивных и костно-травматических ' +
    'изменений не выявлено.',
  'Рентгенологические суставные щели не сужены, равномерные.',
  'Суставные поверхности ровные, чёткие, без признаков деформации.',
  'Параартикулярные мягкие ткани не имеют рентген-позитивных признаков изменений.'
].join('\n')

// The norm is a whole conclusion, so the block starts one blank line below the text above it.
export const FOOT_NORMAL_DESCRIPTION = `\n${FOOT_NORMAL_PHRASE}`

export const FOOT_NORMAL_DIAGNOSIS =
  'Рентген-признаков патологических изменений костей стоп не обнаружено.'
