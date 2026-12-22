// Word status and search for the lexicon.

import { isAcquired, type SrsCard } from './srs'
import type { TranslationLanguage, VocabEntry } from './vocab'

export type WordStatus = 'new' | 'learning' | 'acquired'

export function wordStatus(card: SrsCard | undefined): WordStatus {
  if (!card) return 'new'
  return isAcquired(card) ? 'acquired' : 'learning'
}

const ARABIC_LETTER = /[\u0621-\u064A\u0671-\u06D3]/
// Harakat, tanwin, shadda, sukun, dagger alif, Qur'anic annotation marks, tatweel.
const ARABIC_MARKS = /[\u064B-\u065F\u0670\u06D6-\u06ED\u08F0-\u08FF\u0640]/g

/** Arabic without vowels, with alif and ya variants unified: lets "قال" find "قَالَ". */
export function normalizeArabic(text: string): string {
  return text
    .replace(ARABIC_MARKS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[-\s]/g, '')
}

/** Latin text without accents, macrons, dots, ʿ or apostrophes: lets "qala" find "qāla". */
export function normalizeLatin(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[ʿʾ'’]/g, '')
    .toLowerCase()
    .trim()
}

/** Searches the Arabic form and root (Arabic query) or the transliteration and translations. */
export function matchesQuery(entry: VocabEntry, query: string, language: TranslationLanguage): boolean {
  const trimmed = query.trim()
  if (trimmed === '') return true

  if (ARABIC_LETTER.test(trimmed)) {
    const needle = normalizeArabic(trimmed)
    return normalizeArabic(entry.lemma).includes(needle) || normalizeArabic(entry.root ?? '').includes(needle)
  }

  const needle = normalizeLatin(trimmed)
  const haystacks = [entry.transliteration, entry.translations[language].full, entry.translations[language].flashcard]
  return haystacks.some((text) => normalizeLatin(text).includes(needle))
}
