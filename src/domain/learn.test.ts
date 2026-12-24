import { describe, expect, it } from 'vitest'
import { buildChoices, pickMatchingSet, shuffle } from './choices'
import { completeLearnStep, nextLearnStep, QUIZ_DELAY_STEPS, startLearnSession, type LearnSessionProgress } from './learnSession'
import type { StudyState } from './queue'
import { reviewCard } from './srs'
import { at, makeEntry, makeState } from './testFixtures'

/** Deterministic pseudo-random sequence for tests. */
function seeded(seed = 1) {
  let value = seed
  return () => {
    value = (value * 16807) % 2147483647
    return value / 2147483647
  }
}

const now = at(2026, 1, 10, 9)

/** Plays one step like the UI: quizzes and reviews are answered "good". */
function play(state: StudyState, progress: LearnSessionProgress) {
  const step = nextLearnStep(state, progress, now)
  if (!step) return null
  if (step.kind !== 'discover') {
    const { card, log } = reviewCard(step.entry.id, state.cards[step.entry.id], 'good', now)
    state = { ...state, cards: { ...state.cards, [step.entry.id]: card }, reviewLog: [...state.reviewLog, log] }
  }
  return { step, state, progress: completeLearnStep(progress, step) }
}

describe('learn session', () => {
  it('discovers a new word, then quizzes it after a delay', () => {
    let state = makeState(10, { newCardsPerDay: 3 })
    let progress = startLearnSession()
    const kinds: string[] = []
    for (;;) {
      const result = play(state, progress)
      if (!result) break
      kinds.push(`${result.step.kind}:${result.step.entry.rank}`)
      ;({ state, progress } = result)
    }
    expect(kinds).toEqual(['discover:1', 'discover:2', 'discover:3', 'quiz:1', 'quiz:2', 'quiz:3'])
    expect(QUIZ_DELAY_STEPS).toBe(2)
    expect(Object.keys(state.cards)).toHaveLength(3)
  })

  it('counts discovered words against the daily quota', () => {
    const state = makeState(10, { newCardsPerDay: 1 })
    const progress = completeLearnStep(startLearnSession(), { kind: 'discover', entry: state.entries[0] })
    // The only allowed new word is pending: next is its quiz, not another discovery.
    expect(nextLearnStep(state, progress, now)).toMatchObject({ kind: 'quiz', entry: { rank: 1 } })
  })

  it('puts a ready quiz before due reviews', () => {
    let state = makeState(10, { newCardsPerDay: 1 })
    const { card } = reviewCard('wn_test5', undefined, 'again', now)
    state = { ...state, cards: { wn_test5: card } }
    const progress: LearnSessionProgress = { completedSteps: 3, pendingQuizzes: [{ lemmaId: 'wn_test1', askAfterStep: 3 }] }
    expect(nextLearnStep(state, progress, new Date(now.getTime() + 5 * 60_000))).toMatchObject({ kind: 'quiz' })
  })
})

describe('choices', () => {
  const entries = Array.from({ length: 40 }, (_, i) => makeEntry(i + 1))

  it('shuffles without losing items', () => {
    expect(shuffle([1, 2, 3, 4], seeded()).sort()).toEqual([1, 2, 3, 4])
  })

  it('builds four distinct answers including the target', () => {
    const choices = buildChoices(entries[0], entries, 'fr', 4, seeded())
    expect(choices).toHaveLength(4)
    expect(choices).toContain(entries[0])
    expect(new Set(choices.map((e) => e.translations.fr.flashcard)).size).toBe(4)
  })

  it('never offers a homograph as a distractor', () => {
    const homograph = makeEntry(2, { lemma: entries[0].lemma })
    const pool = [entries[0], homograph, ...entries.slice(2, 6)]
    for (let seed = 1; seed < 20; seed += 1) {
      expect(buildChoices(entries[0], pool, 'fr', 4, seeded(seed))).not.toContain(homograph)
    }
  })

  it('never offers two distractors with the same Arabic form', () => {
    // Like مَا, noun and particle: same form, different meanings, close ranks.
    const twinA = makeEntry(2, { lemma: 'مَا' })
    const twinB = makeEntry(3, { lemma: 'مَا' })
    const pool = [entries[0], twinA, twinB, ...entries.slice(3, 6)]
    // Spread seeds: small ones start with near-zero draws and barely shuffle.
    for (let seed = 1; seed < 40; seed += 1) {
      const lemmas = buildChoices(entries[0], pool, 'fr', 4, seeded(seed * 104_729)).map((e) => e.lemma)
      expect(new Set(lemmas).size).toBe(lemmas.length)
    }
  })

  it('picks matching pairs with unique forms and answers', () => {
    const duplicates = [makeEntry(1), makeEntry(2, { lemma: 'كَلِمَة1' }), makeEntry(3), makeEntry(4)]
    const set = pickMatchingSet(duplicates, 'fr', 4, seeded())
    expect(new Set(set.map((e) => e.lemma)).size).toBe(set.length)
    expect(set).toHaveLength(3)
  })
})
