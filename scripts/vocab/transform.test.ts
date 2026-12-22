import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildVocabDataset, toVocabEntry, validateRawDataset, type RawDataset, type RawEntry } from './transform.ts'

const rawEntry = (overrides: Partial<RawEntry> = {}): RawEntry => ({
  rank: 1,
  lemma_id: 'wv_00000001',
  lemma_ar: 'قَالَ',
  category: 'verb',
  part_of_speech_en: 'PERF,IMPF',
  root_ar: 'ق-و-ل',
  verb_form: 'Form I',
  translation_fr: 'dire ; parler',
  translation_en: 'to say',
  flashcard_fr: 'dire',
  flashcard_en: 'to say',
  occurrences: 1722,
  occurrence_share_pct: 1.77,
  notes_fr: '',
  human_check_first: 'no',
  ...overrides,
})

const dataset = (entries: RawEntry[]): RawDataset => ({
  metadata: { version: 'test', entries: entries.length },
  entries,
})

describe('validateRawDataset', () => {
  it('accepts a valid dataset', () => {
    const second = rawEntry({ rank: 2, lemma_id: 'wn_00000002', category: 'noun', verb_form: '', occurrences: 10 })
    expect(validateRawDataset(dataset([rawEntry(), second]))).toEqual([])
  })

  it('reports duplicate ids and broken ranks', () => {
    const errors = validateRawDataset(dataset([rawEntry(), rawEntry({ rank: 3, occurrences: 5 })]))
    expect(errors).toContainEqual(expect.stringContaining('duplicate lemma_id'))
    expect(errors).toContainEqual(expect.stringContaining('rank 3, expected 2'))
  })

  it('reports missing translations and non-Arabic lemmas', () => {
    const errors = validateRawDataset(dataset([rawEntry({ flashcard_fr: ' ', lemma_ar: 'qala' })]))
    expect(errors).toContainEqual(expect.stringContaining('missing flashcard_fr'))
    expect(errors).toContainEqual(expect.stringContaining('no Arabic letter'))
  })

  it('reports verb_form set on a non-verb', () => {
    const errors = validateRawDataset(dataset([rawEntry({ category: 'noun' })]))
    expect(errors).toContainEqual(expect.stringContaining('verb_form must be set for verbs only'))
  })

  it('reports entry count mismatch with metadata', () => {
    const raw = { metadata: { version: 'test', entries: 2 }, entries: [rawEntry()] }
    expect(validateRawDataset(raw)).toContainEqual(expect.stringContaining('announces 2 entries'))
  })
})

describe('toVocabEntry', () => {
  it('maps fields and converts empty strings and flags', () => {
    const entry = toVocabEntry(rawEntry({ root_ar: '', human_check_first: 'yes' }))
    expect(entry).toMatchObject({
      id: 'wv_00000001',
      lemma: 'قَالَ',
      transliteration: 'qāla',
      root: null,
      verbForm: 'Form I',
      partOfSpeech: null, // verbs: raw field holds tense codes, not a label
      translations: { fr: { flashcard: 'dire', full: 'dire ; parler' } },
      noteFr: null,
      needsExpertCheck: true,
    })
  })

  it('keeps the part of speech for non-verbs', () => {
    const entry = toVocabEntry(rawEntry({ category: 'particle', verb_form: '', part_of_speech_en: 'Preposition' }))
    expect(entry.partOfSpeech).toBe('Preposition')
  })
})

describe('real dataset', () => {
  const root = resolve(import.meta.dirname, '../..')
  const raw = JSON.parse(readFileSync(resolve(root, 'data/raw/quran_vocab_v1_1.json'), 'utf-8')) as RawDataset

  it('passes validation', () => {
    expect(validateRawDataset(raw)).toEqual([])
  })

  it('matches the committed src/data/vocab.json (run `npm run build:vocab` if this fails)', () => {
    const committed = JSON.parse(readFileSync(resolve(root, 'src/data/vocab.json'), 'utf-8'))
    expect(committed).toEqual(buildVocabDataset(raw))
  })

  it('preserves Arabic lemmas exactly', () => {
    const built = buildVocabDataset(raw)
    expect(built.entries.map((e) => e.lemma)).toEqual(raw.entries.map((e) => e.lemma_ar))
    expect(built.entries).toHaveLength(556)
  })
})
