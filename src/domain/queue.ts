// Picks which card to show next. Stateless: the next card is recomputed from the
// progress after every answer, so a card failed with "Again" naturally comes back
// a few minutes later in the same session.

import type { Settings } from './settings'
import { isInReview, isLearningPhase, type ReviewLogEntry, type SrsCard } from './srs'
import { studyDayEnd, studyDayKey } from './studyDay'
import type { VocabEntry } from './vocab'

/** When nothing else is due, learning cards due within this window are shown early. */
export const LEARN_AHEAD_MINUTES = 20

export interface StudyState {
  entries: VocabEntry[]
  cards: Record<string, SrsCard>
  reviewLog: ReviewLogEntry[]
  settings: Settings
}

export type CardKind = 'new' | 'review'

export interface NextCard {
  entry: VocabEntry
  kind: CardKind
}

/**
 * A card in long-term review is due for the whole study day once its due time
 * falls within it; a card still in learning steps is due at its exact time.
 */
export function isDue(card: SrsCard, now: Date): boolean {
  if (isInReview(card)) return card.dueAt < studyDayEnd(now)
  return card.dueAt <= now
}

export function newCardsIntroducedToday(reviewLog: ReviewLogEntry[], now: Date): number {
  const today = studyDayKey(now)
  return reviewLog.filter((log) => log.wasNew && studyDayKey(new Date(log.reviewedAt)) === today).length
}

/** Entries within the goal that were never studied, by frequency rank. */
export function unseenEntries(state: StudyState): VocabEntry[] {
  return state.entries.filter((entry) => entry.rank <= state.settings.goal && !state.cards[entry.id])
}

export function remainingNewToday(state: StudyState, now: Date): number {
  const quota = Math.max(0, state.settings.newCardsPerDay - newCardsIntroducedToday(state.reviewLog, now))
  return Math.min(quota, unseenEntries(state).length)
}

/** Studied entries due now, most overdue first. Entries no longer in the dataset are ignored. */
export function dueEntries(state: StudyState, now: Date): VocabEntry[] {
  return state.entries
    .filter((entry) => {
      const card = state.cards[entry.id]
      return card !== undefined && isDue(card, now)
    })
    .sort((a, b) => state.cards[a.id].dueAt.getTime() - state.cards[b.id].dueAt.getTime())
}

export function getNextCard(state: StudyState, now: Date): NextCard | null {
  const [firstDue] = dueEntries(state, now)
  if (firstDue) return { entry: firstDue, kind: 'review' }

  if (remainingNewToday(state, now) > 0) {
    return { entry: unseenEntries(state)[0], kind: 'new' }
  }

  const learnAheadLimit = new Date(now.getTime() + LEARN_AHEAD_MINUTES * 60_000)
  const upcoming = state.entries
    .filter((entry) => {
      const card = state.cards[entry.id]
      return card !== undefined && isLearningPhase(card) && card.dueAt <= learnAheadLimit
    })
    .sort((a, b) => state.cards[a.id].dueAt.getTime() - state.cards[b.id].dueAt.getTime())
  return upcoming[0] ? { entry: upcoming[0], kind: 'review' } : null
}
