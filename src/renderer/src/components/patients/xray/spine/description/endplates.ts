export const ENDPLATE_SEVERITIES = ['Норма', 'Слабо выраженный', 'Умеренный', 'Выраженный'] as const

export type EndplateSeverity = (typeof ENDPLATE_SEVERITIES)[number]

const ENDPLATE_NORMAL_DESCRIPTION =
  'Замыкательные пластинки тел позвонков ровные, четкие, без признаков субхондрального склероза.'

/** Only the norm is worded so far; the sclerotic severities get their text later. */
export const ENDPLATE_DESCRIPTIONS: Partial<Record<EndplateSeverity, string>> = {
  Норма: ENDPLATE_NORMAL_DESCRIPTION
}
