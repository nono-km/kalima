import type { TranslationLanguage } from './vocab'

/** Look of the app: "modern" (frosted glass) or "minimal" (the first, flat design). */
export type AppStyle = 'modern' | 'minimal'
export const APP_STYLES: readonly AppStyle[] = ['modern', 'minimal']

export interface Settings {
  /** Number of most frequent lemmas to learn (new cards are taken from ranks 1..goal). */
  goal: number
  /** Maximum number of new cards introduced per study day. */
  newCardsPerDay: number
  translationLanguage: TranslationLanguage
  /** Show the Latin pronunciation on the card back. */
  showTransliteration: boolean
  style: AppStyle
}

export const DEFAULT_SETTINGS: Settings = {
  goal: 100,
  newCardsPerDay: 10,
  translationLanguage: 'fr',
  showTransliteration: true,
  style: 'modern',
}

export const GOAL_PRESETS = [100, 250, 500] as const
export const NEW_CARDS_PER_DAY_PRESETS = [5, 10, 15, 20, 30] as const
