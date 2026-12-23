// Interface language: one dictionary per language, chosen by the "Langue / Language"
// setting, which also selects the translations shown on the cards.

import { createContext, useContext } from 'react'
import type { TranslationLanguage } from '../../domain/vocab'
import { formatters, type Formatters } from '../format'
import { en } from './en'
import { fr, type Messages } from './fr'

export type { Messages }

export interface I18n {
  language: TranslationLanguage
  t: Messages
  format: Formatters
}

const DICTIONARIES: Record<TranslationLanguage, Messages> = { fr, en }

export function createI18n(language: TranslationLanguage): I18n {
  return { language, t: DICTIONARIES[language], format: formatters(language) }
}

export const I18nContext = createContext<I18n>(createI18n('fr'))

export const useI18n = (): I18n => useContext(I18nContext)
