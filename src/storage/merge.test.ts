import { describe, expect, it } from 'vitest'
import { reviewCard, type ReviewRating } from '../domain/srs'
import { at } from '../domain/testFixtures'
import { emptyAppData, type AppData } from './appData'
import { mergeAppData } from './merge'

function answer(data: AppData, lemmaId: string, rating: ReviewRating, when: Date): AppData {
  const { card, log } = reviewCard(lemmaId, data.cards[lemmaId], rating, when)
  return { ...data, cards: { ...data.cards, [lemmaId]: card }, reviewLog: [...data.reviewLog, log] }
}

describe('mergeAppData', () => {
  // Both devices start from the same history, then each studies on its own.
  const shared = answer(emptyAppData(), 'w1', 'good', at(2026, 1, 1, 9))
  const phone = answer(answer(shared, 'w2', 'good', at(2026, 1, 2, 9)), 'w1', 'again', at(2026, 1, 6, 9))
  const laptop = answer(shared, 'w3', 'easy', at(2026, 1, 3, 9))

  it('keeps every review from both devices, once, in order', () => {
    const merged = mergeAppData(laptop, phone)
    expect(merged.reviewLog.map((log) => log.lemmaId)).toEqual(['w1', 'w2', 'w3', 'w1'])
  })

  it('keeps the most recently reviewed state of each card', () => {
    const merged = mergeAppData(laptop, phone)
    expect(Object.keys(merged.cards).sort()).toEqual(['w1', 'w2', 'w3'])
    expect(merged.cards.w1).toEqual(phone.cards.w1)
    expect(merged.cards.w3).toEqual(laptop.cards.w3)
  })

  it('gives the same result whichever copy is local', () => {
    expect(mergeAppData(phone, laptop).cards).toEqual(mergeAppData(laptop, phone).cards)
    expect(mergeAppData(phone, laptop).reviewLog).toEqual(mergeAppData(laptop, phone).reviewLog)
  })

  it('changes nothing when merging a copy with itself', () => {
    expect(mergeAppData(phone, phone)).toEqual(phone)
  })

  it('keeps the most recently changed settings', () => {
    const older = { ...phone, settings: { ...phone.settings, goal: 250 }, settingsUpdatedAt: '2026-01-02T00:00:00Z' }
    const newer = { ...laptop, settings: { ...laptop.settings, goal: 500 }, settingsUpdatedAt: '2026-01-05T00:00:00Z' }
    expect(mergeAppData(older, newer).settings.goal).toBe(500)
    expect(mergeAppData(newer, older).settings.goal).toBe(500)
    // Settings never changed on the cloud copy: the local ones stay.
    expect(mergeAppData(older, laptop).settings.goal).toBe(250)
  })

  it('keeps the largest "learn more" allowance per day', () => {
    const a = { ...phone, extraNewCards: { '2026-01-02': 5 } }
    const b = { ...laptop, extraNewCards: { '2026-01-02': 10, '2026-01-03': 5 } }
    expect(mergeAppData(a, b).extraNewCards).toEqual({ '2026-01-02': 10, '2026-01-03': 5 })
  })
})
