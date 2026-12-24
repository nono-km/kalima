import { describe, expect, it } from 'vitest'
import { reviewCard } from '../domain/srs'
import { at } from '../domain/testFixtures'
import { emptyAppData, fromStored, InvalidAppDataError, toStored, type AppData } from './appData'
import { createLocalStorageRepository } from './localStorageRepository'

/** Minimal in-memory implementation of the Web Storage API. */
function memoryStorage(): Storage {
  const items = new Map<string, string>()
  return {
    get length() {
      return items.size
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => void items.delete(key),
    setItem: (key, value) => void items.set(key, value),
  }
}

function sampleData(): AppData {
  const { card, log } = reviewCard('wn_1', undefined, 'good', at(2026, 1, 10, 9))
  return { ...emptyAppData(), cards: { wn_1: card }, reviewLog: [log] }
}

describe('app data serialisation', () => {
  it('round-trips through JSON', () => {
    const data = sampleData()
    expect(fromStored(JSON.parse(JSON.stringify(toStored(data))))).toEqual(data)
  })

  it('rejects unrelated JSON', () => {
    expect(() => fromStored({ hello: 'world' })).toThrow(InvalidAppDataError)
  })

  it('rejects a corrupted review log', () => {
    const stored = toStored(sampleData())
    const broken = { ...stored, reviewLog: [{ lemmaId: 'wn_1', rating: 'perfect', reviewedAt: 'x' }] }
    expect(() => fromStored(broken)).toThrow(InvalidAppDataError)
  })

  it('accepts data saved before "learn more" existed', () => {
    const { extraNewCards: _omitted, ...older } = toStored(sampleData())
    expect(fromStored(older).extraNewCards).toEqual({})
  })

  it('fills settings added after the backup was made with defaults', () => {
    const stored = { ...toStored(sampleData()), settings: { goal: 250 } }
    expect(fromStored(stored).settings).toMatchObject({ goal: 250, newCardsPerDay: 10, translationLanguage: 'fr', style: 'modern' })
  })
})

describe('localStorage repository', () => {
  it('starts empty, then persists what is saved', () => {
    const storage = memoryStorage()
    const repository = createLocalStorageRepository(storage)
    expect(repository.load()).toEqual(emptyAppData())

    const data = sampleData()
    repository.save(data)
    expect(createLocalStorageRepository(storage).load()).toEqual(data)
  })

  it('keeps a copy of unreadable data instead of deleting it', () => {
    const storage = memoryStorage()
    storage.setItem('quran-vocab:data', '{not json')
    const original = console.error
    console.error = () => {}
    try {
      expect(createLocalStorageRepository(storage).load()).toEqual(emptyAppData())
    } finally {
      console.error = original
    }
    expect(storage.length).toBe(2)
  })
})
