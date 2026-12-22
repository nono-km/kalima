// Shared builders for domain tests.

import { DEFAULT_SETTINGS, type Settings } from './settings'
import type { StudyState } from './queue'
import type { VocabEntry } from './vocab'

export function makeEntry(rank: number, overrides: Partial<VocabEntry> = {}): VocabEntry {
  return {
    id: `wn_test${rank}`,
    rank,
    lemma: `كَلِمَة${rank}`,
    transliteration: `kalimah${rank}`,
    category: 'noun',
    root: null,
    verbForm: null,
    partOfSpeech: 'Noun (Ism)',
    translations: {
      fr: { flashcard: `mot ${rank}`, full: `mot ${rank}` },
      en: { flashcard: `word ${rank}`, full: `word ${rank}` },
    },
    occurrences: 1000 - rank,
    coverageSharePct: 1,
    noteFr: null,
    needsExpertCheck: false,
    ...overrides,
  }
}

export function makeState(entryCount: number, settings: Partial<Settings> = {}): StudyState {
  return {
    entries: Array.from({ length: entryCount }, (_, i) => makeEntry(i + 1)),
    cards: {},
    reviewLog: [],
    settings: { ...DEFAULT_SETTINGS, ...settings },
    extraNewCards: {},
  }
}

/** Local-time date helper: at(2026, 1, 10, 9) = 10 Jan 2026 09:00 local. */
export const at = (year: number, month: number, day: number, hour = 12, minute = 0): Date =>
  new Date(year, month - 1, day, hour, minute)
