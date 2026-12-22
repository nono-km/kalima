import { describe, expect, it } from 'vitest'
import { practiceEntries, practiceRound } from './practice'
import type { StudyState } from './queue'
import { reviewCard, type ReviewRating } from './srs'
import { at, makeState } from './testFixtures'

const now = at(2026, 1, 10, 9)

function answer(state: StudyState, id: string, rating: ReviewRating, when: Date): StudyState {
  const { card, log } = reviewCard(id, state.cards[id], rating, when)
  return { ...state, cards: { ...state.cards, [id]: card }, reviewLog: [...state.reviewLog, log] }
}

describe('practice sets', () => {
  let state = makeState(6)
  state = answer(state, 'wn_test1', 'good', at(2026, 1, 9, 9))
  state = answer(state, 'wn_test2', 'hard', now)
  state = answer(state, 'wn_test3', 'good', now)
  state.cards.wn_test3 = { ...state.cards.wn_test3, stability: 50 } // acquired
  const ids = (set: Parameters<typeof practiceEntries>[1]) => practiceEntries(state, set, now).map((e) => e.id)

  it('only ever offers studied words', () => {
    expect(ids('studied')).toEqual(['wn_test1', 'wn_test2', 'wn_test3'])
  })

  it('selects words still being learned', () => {
    expect(ids('learning')).toEqual(['wn_test1', 'wn_test2'])
  })

  it('selects words answered with difficulty', () => {
    expect(ids('difficult')).toEqual(['wn_test2'])
  })

  it('selects words introduced today', () => {
    expect(ids('today')).toEqual(['wn_test2', 'wn_test3'])
  })

  it('limits a round size by mode', () => {
    const many = makeState(30).entries
    expect(practiceRound(many, 'choice')).toHaveLength(10)
    expect(practiceRound(many, 'matching')).toHaveLength(5)
  })
})
