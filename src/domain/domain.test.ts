import { describe, expect, it } from 'vitest'
import { nextLearnStep, startLearnSession } from './learnSession'
import { dailyActivity, studyStreak, summarizeProgress } from './progress'
import {
  addLearnMoreBatch,
  isDue,
  LEARN_MORE_BATCH,
  newCardsIntroducedToday,
  remainingNewToday,
  type StudyState,
} from './queue'
import { createCard, deserializeCard, previewDueDates, reviewCard, serializeCard, type ReviewRating } from './srs'
import { studyDayKey, studyDayStart } from './studyDay'
import { at, makeEntry, makeState } from './testFixtures'
import { findHomographIds } from './vocab'

/** Applies an answer to the state, like the UI does. */
function answer(state: StudyState, lemmaId: string, rating: ReviewRating, now: Date): StudyState {
  const { card, log } = reviewCard(lemmaId, state.cards[lemmaId], rating, now)
  return { ...state, cards: { ...state.cards, [lemmaId]: card }, reviewLog: [...state.reviewLog, log] }
}

describe('study day', () => {
  it('starts at 04:00 local time', () => {
    expect(studyDayKey(at(2026, 1, 10, 3, 59))).toBe('2026-01-09')
    expect(studyDayKey(at(2026, 1, 10, 4, 0))).toBe('2026-01-10')
    expect(studyDayStart(at(2026, 1, 10, 1))).toEqual(at(2026, 1, 9, 4))
  })
})

describe('srs', () => {
  const now = at(2026, 1, 10, 9)

  it('flags the first review of a card as new', () => {
    const first = reviewCard('id', undefined, 'good', now)
    expect(first.log.wasNew).toBe(true)
    const second = reviewCard('id', first.card, 'good', first.card.dueAt)
    expect(second.log.wasNew).toBe(false)
  })

  it('brings a failed new card back within minutes', () => {
    const { card } = reviewCard('id', undefined, 'again', now)
    const minutes = (card.dueAt.getTime() - now.getTime()) / 60_000
    expect(minutes).toBeGreaterThan(0)
    expect(minutes).toBeLessThanOrEqual(10)
  })

  it('orders preview due dates from again to easy', () => {
    const preview = previewDueDates(undefined, now)
    expect(preview.again <= preview.hard).toBe(true)
    expect(preview.hard <= preview.good).toBe(true)
    expect(preview.good < preview.easy).toBe(true)
  })

  it('round-trips cards through JSON storage', () => {
    const { card } = reviewCard('id', createCard(now), 'good', now)
    const restored = deserializeCard(JSON.parse(JSON.stringify(serializeCard(card))))
    expect(restored).toEqual(card)
    expect(() => reviewCard('id', restored, 'good', restored.dueAt)).not.toThrow()
  })
})

describe('queue', () => {
  const now = at(2026, 1, 10, 9)
  /** First step of a fresh daily session. */
  const firstStep = (state: StudyState, when: Date) => nextLearnStep(state, startLearnSession(), when)

  it('introduces new cards by frequency rank', () => {
    expect(firstStep(makeState(5), now)).toMatchObject({ entry: { rank: 1 }, kind: 'discover' })
  })

  it('stops introducing new cards after the daily limit', () => {
    let state = makeState(10, { newCardsPerDay: 2 })
    state = answer(state, 'wn_test1', 'easy', now)
    state = answer(state, 'wn_test2', 'easy', now)
    expect(newCardsIntroducedToday(state.reviewLog, now)).toBe(2)
    expect(firstStep(state, now)).toBeNull()
    // Next study day, the quota is available again.
    expect(firstStep(state, at(2026, 1, 11, 9))).toMatchObject({ entry: { rank: 3 }, kind: 'discover' })
  })

  it('lets the user learn one more batch once the daily limit is reached', () => {
    let state = makeState(20, { newCardsPerDay: 2 })
    state = answer(state, 'wn_test1', 'easy', now)
    state = answer(state, 'wn_test2', 'easy', now)
    expect(firstStep(state, now)).toBeNull()

    state = { ...state, extraNewCards: addLearnMoreBatch(state, now) }
    expect(remainingNewToday(state, now)).toBe(LEARN_MORE_BATCH)
    expect(firstStep(state, now)).toMatchObject({ entry: { rank: 3 }, kind: 'discover' })
    // The extra batch only applies to the day it was requested.
    expect(remainingNewToday(state, at(2026, 1, 11, 9))).toBe(2)
  })

  it('never introduces cards beyond the goal', () => {
    let state = makeState(5, { goal: 1 })
    state = answer(state, 'wn_test1', 'easy', now)
    expect(firstStep(state, now)).toBeNull()
  })

  it('shows due reviews before new cards', () => {
    let state = makeState(5)
    state = answer(state, 'wn_test3', 'good', at(2026, 1, 1, 9))
    const dueDay = state.cards.wn_test3.dueAt
    expect(firstStep(state, dueDay)).toMatchObject({ entry: { rank: 3 }, kind: 'review' })
  })

  it('brings a card answered "again" back in the same session', () => {
    let state = makeState(1)
    state = answer(state, 'wn_test1', 'again', now)
    expect(firstStep(state, now)).toMatchObject({ entry: { rank: 1 }, kind: 'review' })
  })

  it('treats a review card due later today as due now, but not one due tomorrow', () => {
    const { card } = reviewCard('id', undefined, 'good', at(2026, 1, 1, 9))
    const dueDay = card.dueAt
    const earlyThatDay = new Date(studyDayStart(dueDay).getTime() + 60_000)
    expect(isDue(card, earlyThatDay)).toBe(true)
    expect(isDue(card, new Date(studyDayStart(dueDay).getTime() - 60_000))).toBe(false)
  })

  it('ignores progress for lemmas no longer in the dataset', () => {
    let state = makeState(1, { goal: 0 })
    state = answer(state, 'removed_id', 'again', now)
    expect(firstStep(state, now)).toBeNull()
  })
})

describe('progress', () => {
  const now = at(2026, 1, 10, 9)

  it('counts studied, learning and acquired cards', () => {
    let state = makeState(10, { goal: 5 })
    state = answer(state, 'wn_test1', 'good', now)
    state = answer(state, 'wn_test2', 'good', now)
    // Simulate a long-remembered card.
    state.cards.wn_test2 = { ...state.cards.wn_test2, stability: 30 }

    const summary = summarizeProgress(state, now)
    expect(summary).toMatchObject({ goal: 5, studied: 2, learning: 1, acquired: 1, notStarted: 3 })
    expect(summary.goalBreakdown).toEqual({ acquired: 1, learning: 1, notStarted: 3 })
    expect(summary.acquiredCoveragePct).toBe(1)
    expect(summary.goalCoveragePct).toBe(5)
  })

  it('keeps cards studied beyond the goal out of the goal breakdown', () => {
    let state = makeState(10, { goal: 5 })
    state = answer(state, 'wn_test1', 'good', now)
    state = { ...state, settings: { ...state.settings, goal: 0 } }
    const summary = summarizeProgress(state, now)
    expect(summary.studied).toBe(1)
    expect(summary.goalBreakdown).toEqual({ acquired: 0, learning: 0, notStarted: 0 })
  })

  it('returns zero-filled daily activity, oldest first', () => {
    let state = makeState(3)
    state = answer(state, 'wn_test1', 'good', at(2026, 1, 9, 10))
    state = answer(state, 'wn_test2', 'good', now)
    state = answer(state, 'wn_test3', 'good', now)
    expect(dailyActivity(state, now, 3)).toEqual([
      { day: '2026-01-08', reviews: 0 },
      { day: '2026-01-09', reviews: 1 },
      { day: '2026-01-10', reviews: 2 },
    ])
  })
})

describe('study streak', () => {
  const now = at(2026, 1, 10, 9)

  it('counts consecutive study days ending today', () => {
    let state = makeState(5)
    state = answer(state, 'wn_test1', 'good', at(2026, 1, 8, 10))
    state = answer(state, 'wn_test2', 'good', at(2026, 1, 9, 10))
    state = answer(state, 'wn_test3', 'good', now)
    expect(studyStreak(state, now)).toBe(3)
  })

  it('keeps yesterday’s streak until today is over, and breaks on a missed day', () => {
    let state = makeState(5)
    state = answer(state, 'wn_test1', 'good', at(2026, 1, 7, 10))
    state = answer(state, 'wn_test2', 'good', at(2026, 1, 9, 10))
    expect(studyStreak(state, now)).toBe(1)
    expect(studyStreak(makeState(5), now)).toBe(0)
  })
})

describe('homographs', () => {
  it('finds entries sharing the same lemma', () => {
    const entries = [makeEntry(1, { lemma: 'مَا' }), makeEntry(2, { lemma: 'مَا' }), makeEntry(3)]
    expect(findHomographIds(entries)).toEqual(new Set(['wn_test1', 'wn_test2']))
  })
})
