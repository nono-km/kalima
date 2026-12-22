import type { TranslationLanguage } from './vocab'

export interface Settings {
  /** Number of most frequent lemmas to learn (new cards are taken from ranks 1..goal). */
  goal: number
  /** Maximum number of new cards introduced per study day. */
  newCardsPerDay: number
  translationLanguage: TranslationLanguage
  /** Show the Latin pronunciation on the card back. */
  showTransliteration: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  goal: 100,
  newCardsPerDay: 10,
  translationLanguage: 'fr',
  showTransliteration: true,
}

export const GOAL_PRESETS = [100, 250, 500] as const
export const NEW_CARDS_PER_DAY_PRESETS = [5, 10, 15, 20, 30] as const
