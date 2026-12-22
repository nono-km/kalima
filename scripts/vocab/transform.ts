// Validation and transformation of the raw dataset into the app vocabulary.
// Pure functions: no file access, so they can be unit-tested.

import type { LemmaCategory, VocabDataset, VocabEntry } from '../../src/domain/vocab.ts'
import { transliterate } from './transliterate.ts'

/** Shape of data/raw/quran_vocab_v*.json (only the fields we rely on are typed). */
export interface RawDataset {
  metadata: { version: string; entries: number }
  entries: RawEntry[]
}

export interface RawEntry {
  rank: number
  lemma_id: string
  lemma_ar: string
  category: string
  part_of_speech_en: string
  root_ar: string
  verb_form: string
  translation_fr: string
  translation_en: string
  flashcard_fr: string
  flashcard_en: string
  occurrences: number
  occurrence_share_pct: number
  notes_fr: string
  human_check_first: string
}

const CATEGORIES: readonly LemmaCategory[] = ['noun', 'verb', 'particle']
const ID_PATTERN = /^w[nvp]_[a-z0-9_]+$/
const ARABIC_LETTER = /[\u0621-\u064A\u0671-\u06D3]/
const REQUIRED_TEXT_FIELDS = [
  'lemma_id',
  'lemma_ar',
  'translation_fr',
  'translation_en',
  'flashcard_fr',
  'flashcard_en',
] as const

/** Returns every problem found, so a broken dataset is reported in one run. */
export function validateRawDataset(raw: RawDataset): string[] {
  const errors: string[] = []
  const { entries } = raw

  if (entries.length !== raw.metadata.entries) {
    errors.push(`metadata announces ${raw.metadata.entries} entries, found ${entries.length}`)
  }

  const seenIds = new Set<string>()
  entries.forEach((entry, index) => {
    const where = `entry #${index + 1} (${entry.lemma_id || 'no id'})`

    for (const field of REQUIRED_TEXT_FIELDS) {
      if (typeof entry[field] !== 'string' || entry[field].trim() === '') {
        errors.push(`${where}: missing ${field}`)
      }
    }
    if (entry.rank !== index + 1) {
      errors.push(`${where}: rank ${entry.rank}, expected ${index + 1}`)
    }
    if (!ID_PATTERN.test(entry.lemma_id)) {
      errors.push(`${where}: malformed lemma_id`)
    }
    if (seenIds.has(entry.lemma_id)) {
      errors.push(`${where}: duplicate lemma_id`)
    }
    seenIds.add(entry.lemma_id)

    if (!ARABIC_LETTER.test(entry.lemma_ar)) {
      errors.push(`${where}: lemma_ar contains no Arabic letter`)
    }
    if (entry.lemma_ar.normalize('NFC') !== entry.lemma_ar) {
      errors.push(`${where}: lemma_ar is not NFC-normalised`)
    }
    if (!CATEGORIES.includes(entry.category as LemmaCategory)) {
      errors.push(`${where}: unknown category "${entry.category}"`)
    }
    if ((entry.category === 'verb') !== (entry.verb_form !== '')) {
      errors.push(`${where}: verb_form must be set for verbs only`)
    }
    if (!Number.isInteger(entry.occurrences) || entry.occurrences <= 0) {
      errors.push(`${where}: occurrences must be a positive integer`)
    }
    if (index > 0 && entry.occurrences > entries[index - 1].occurrences) {
      errors.push(`${where}: occurrences not in decreasing order`)
    }
    if (typeof entry.occurrence_share_pct !== 'number' || entry.occurrence_share_pct < 0) {
      errors.push(`${where}: invalid occurrence_share_pct`)
    }
    if (entry.human_check_first !== 'yes' && entry.human_check_first !== 'no') {
      errors.push(`${where}: human_check_first must be "yes" or "no"`)
    }
  })

  return errors
}

const emptyToNull = (value: string): string | null => (value.trim() === '' ? null : value)

export function toVocabEntry(raw: RawEntry): VocabEntry {
  const category = raw.category as LemmaCategory
  return {
    id: raw.lemma_id,
    rank: raw.rank,
    lemma: raw.lemma_ar,
    transliteration: transliterate(raw.lemma_ar),
    category,
    root: emptyToNull(raw.root_ar),
    verbForm: emptyToNull(raw.verb_form),
    partOfSpeech: category === 'verb' ? null : emptyToNull(raw.part_of_speech_en),
    translations: {
      fr: { flashcard: raw.flashcard_fr, full: raw.translation_fr },
      en: { flashcard: raw.flashcard_en, full: raw.translation_en },
    },
    occurrences: raw.occurrences,
    coverageSharePct: raw.occurrence_share_pct,
    noteFr: emptyToNull(raw.notes_fr),
    needsExpertCheck: raw.human_check_first === 'yes',
  }
}

/** Validates then transforms; throws with the full error list if the dataset is invalid. */
export function buildVocabDataset(raw: RawDataset): VocabDataset {
  const errors = validateRawDataset(raw)
  if (errors.length > 0) {
    throw new Error(`Invalid dataset (${errors.length} problems):\n- ${errors.join('\n- ')}`)
  }
  return {
    datasetVersion: raw.metadata.version,
    entries: raw.entries.map(toVocabEntry),
  }
}
