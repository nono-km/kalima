// Free practice ("S'entraîner"): pick a set of studied words and an exercise.
// Practice never changes the FSRS schedule: only the daily session does.

import { shuffle, type Random } from './choices'
import type { StudyState } from './queue'
import { isAcquired, type ReviewRating } from './srs'
import { studyDayKey } from './studyDay'
import type { VocabEntry } from './vocab'

export const PRACTICE_SETS = ['learning', 'difficult', 'today', 'studied'] as const
export type PracticeSet = (typeof PRACTICE_SETS)[number]

export const PRACTICE_MODES = ['flashcards', 'choice', 'listening', 'matching'] as const
export type PracticeMode = (typeof PRACTICE_MODES)[number]

/** Words needed to play each mode (matching needs pairs to tell apart). */
export const MIN_WORDS: Record<PracticeMode, number> = { flashcards: 1, choice: 1, listening: 1, matching: 3 }

/** Words per practice round. */
export const PRACTICE_ROUND_SIZE = 10
export const MATCHING_ROUND_SIZE = 5

const HARD_RATINGS: ReviewRating[] = ['again', 'hard']

export function practiceEntries(state: StudyState, set: PracticeSet, now: Date): VocabEntry[] {
  const lastRating = new Map<string, ReviewRating>()
  for (const log of state.reviewLog) lastRating.set(log.lemmaId, log.rating)
  const today = studyDayKey(now)
  const introducedToday = new Set(
    state.reviewLog.filter((log) => log.wasNew && studyDayKey(new Date(log.reviewedAt)) === today).map((log) => log.lemmaId),
  )

  return state.entries.filter((entry) => {
    const card = state.cards[entry.id]
    if (!card) return false
    switch (set) {
      case 'learning':
        return !isAcquired(card)
      case 'difficult':
        // Forgotten at least once, or last answered with difficulty.
        return card.lapses > 0 || HARD_RATINGS.includes(lastRating.get(entry.id) ?? 'good')
      case 'today':
        return introducedToday.has(entry.id)
      case 'studied':
        return true
    }
  })
}

/** A random round of words from the chosen set. */
export function practiceRound(entries: VocabEntry[], mode: PracticeMode, random: Random = Math.random): VocabEntry[] {
  return shuffle(entries, random).slice(0, mode === 'matching' ? MATCHING_ROUND_SIZE : PRACTICE_ROUND_SIZE)
}
