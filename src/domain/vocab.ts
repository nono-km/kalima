// App-facing vocabulary model, generated from data/raw by scripts/build-vocab.ts.

export type LemmaCategory = 'noun' | 'verb' | 'particle'

export type TranslationLanguage = 'fr' | 'en'

export interface Translation {
  /** Short answer shown prominently on the card back. */
  flashcard: string
  /** Every sense, as listed in the dataset (senses separated by ";"). */
  full: string
}

export interface VocabEntry {
  /** Stable identifier from the dataset; user progress is keyed on it. */
  id: string
  /** 1 = most frequent. */
  rank: number
  /** Vocalised Arabic lemma, as displayed. */
  lemma: string
  category: LemmaCategory
  /** Root letters separated by "-", or null when the lemma has no root. */
  root: string | null
  /** e.g. "Form IV" — verbs only. */
  verbForm: string | null
  /** Grammatical label for nouns and particles; null for verbs (raw field holds tense codes). */
  partOfSpeech: string | null
  translations: Record<TranslationLanguage, Translation>
  /** Occurrences in the Qur'an for this lemma. */
  occurrences: number
  /** Share of the Qur'an's lexical units covered by this lemma, in percent. */
  coverageSharePct: number
  /** Linguistic note in French, if any. */
  noteFr: string | null
  /** Flagged in the dataset as deserving a human check first. */
  needsExpertCheck: boolean
}

export interface VocabDataset {
  datasetVersion: string
  entries: VocabEntry[]
}

/**
 * Ids of entries whose Arabic lemma is shared with another entry (e.g. مَا noun vs particle).
 * Their card front needs a hint, otherwise the expected answer is ambiguous.
 */
export function findHomographIds(entries: VocabEntry[]): Set<string> {
  const countByLemma = new Map<string, number>()
  for (const entry of entries) countByLemma.set(entry.lemma, (countByLemma.get(entry.lemma) ?? 0) + 1)
  return new Set(entries.filter((entry) => (countByLemma.get(entry.lemma) ?? 0) > 1).map((entry) => entry.id))
}
