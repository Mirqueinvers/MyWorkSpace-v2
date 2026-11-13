export const DISC_SPACES_SEVERITIES = ['Норма', 'Умеренно', 'Выраженно', 'Резко'] as const

export type DiscSpacesSeverity = (typeof DISC_SPACES_SEVERITIES)[number]

// The other severities have no phrasing yet, so only the norm can be added for now.
export const DISC_SPACES_DESCRIPTIONS: Partial<Record<DiscSpacesSeverity, string>> = {
  Норма: 'Высота рентгеновских межпозвонковых пространств на всем протяжении сохранена.'
}
