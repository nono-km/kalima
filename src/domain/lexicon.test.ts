import { describe, expect, it } from 'vitest'
import { matchesQuery, normalizeArabic, normalizeLatin, wordStatus } from './lexicon'
import { reviewCard } from './srs'
import { at, makeEntry } from './testFixtures'

const qala = makeEntry(11, {
  lemma: 'قَالَ',
  transliteration: 'qāla',
  root: 'ق-و-ل',
  translations: { fr: { flashcard: 'dire', full: 'dire ; parler' }, en: { flashcard: 'to say', full: 'to say' } },
})

describe('lexicon search', () => {
  it('ignores Arabic vowels and alif variants', () => {
    expect(normalizeArabic('قَالَ')).toBe('قال')
    expect(normalizeArabic('إِلَى')).toBe('الي')
    expect(matchesQuery(qala, 'قال', 'fr')).toBe(true)
  })

  it('finds a word by its root', () => {
    expect(matchesQuery(qala, 'قول', 'fr')).toBe(true)
  })

  it('ignores macrons, accents and case in Latin queries', () => {
    expect(normalizeLatin('ʿĀlamīn')).toBe('alamin')
    expect(matchesQuery(qala, 'QALA', 'fr')).toBe(true)
    expect(matchesQuery(qala, 'parler', 'fr')).toBe(true)
    expect(matchesQuery(qala, 'parler', 'en')).toBe(false)
  })

  it('matches everything on an empty query', () => {
    expect(matchesQuery(qala, '  ', 'fr')).toBe(true)
  })
})

describe('word status', () => {
  it('goes from new to learning to acquired', () => {
    expect(wordStatus(undefined)).toBe('new')
    const { card } = reviewCard('id', undefined, 'good', at(2026, 1, 10))
    expect(wordStatus(card)).toBe('learning')
    expect(wordStatus({ ...card, stability: 40 })).toBe('acquired')
  })
})
