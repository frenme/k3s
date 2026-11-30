/** The spacing scale of tokens.css (--space-N); check-tokens fails when the two differ. */
export const SPACE = [0, 2, 4, 6, 8, 10, 12, 14, 16, 20, 22, 24, 32, 40] as const

export type Space = (typeof SPACE)[number]
