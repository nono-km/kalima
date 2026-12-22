// Thin wrapper around ts-fsrs: the rest of the app never imports ts-fsrs directly,
// so the scheduler can be swapped or reconfigured in one place.

import { DefaultScheduler, Rating, State, type DefaultSchedulerCard, type Grade } from 'ts-fsrs'

/** Target probability of recalling a card when it comes due (FSRS default). */
export const DESIRED_RETENTION = 0.9

/** A card counts as "acquired" once FSRS expects it to stay remembered ≥ 21 days (Anki's "mature"). */
export const ACQUIRED_STABILITY_DAYS = 21

const scheduler = await DefaultScheduler({
  desiredRetention: DESIRED_RETENTION,
  // Small random spread on long intervals, so cards learned together don't all come back the same day.
  enableFuzz: true,
})

export type SrsCard = DefaultSchedulerCard

export const REVIEW_RATINGS = ['again', 'hard', 'good', 'easy'] as const
export type ReviewRating = (typeof REVIEW_RATINGS)[number]

const FSRS_RATING: Record<ReviewRating, Grade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
}

/** One answer given by the user; the review history is an append-only list of these. */
export interface ReviewLogEntry {
  lemmaId: string
  rating: ReviewRating
  reviewedAt: string // ISO 8601
  /** True when this review introduced the card (it was never studied before). */
  wasNew: boolean
}

export function createCard(now: Date): SrsCard {
  return scheduler.newCard({ now })
}

export function reviewCard(
  lemmaId: string,
  card: SrsCard | undefined,
  rating: ReviewRating,
  now: Date,
): { card: SrsCard; log: ReviewLogEntry } {
  const current = card ?? createCard(now)
  const result = scheduler.review({ card: current, grade: FSRS_RATING[rating], now })
  return {
    card: result.card,
    log: { lemmaId, rating, reviewedAt: now.toISOString(), wasNew: current.state === State.New },
  }
}

/** Next due date for each possible answer, to label the rating buttons. */
export function previewDueDates(card: SrsCard | undefined, now: Date): Record<ReviewRating, Date> {
  const current = card ?? createCard(now)
  const dueDates = {} as Record<ReviewRating, Date>
  for (const item of scheduler.preview({ card: current, now })) {
    const rating = REVIEW_RATINGS[item.grade - 1]
    dueDates[rating] = item.card.dueAt
  }
  return dueDates
}

export const isLearningPhase = (card: SrsCard): boolean =>
  card.state === State.Learning || card.state === State.Relearning

export const isAcquired = (card: SrsCard): boolean =>
  card.state === State.Review && card.stability >= ACQUIRED_STABILITY_DAYS

export const isInReview = (card: SrsCard): boolean => card.state === State.Review

// --- Serialisation: ts-fsrs cards hold Date objects, storage holds JSON. ---

export type StoredCard = Omit<SrsCard, 'dueAt' | 'lastReviewAt'> & {
  dueAt: string
  lastReviewAt: string | null
}

export function serializeCard(card: SrsCard): StoredCard {
  return {
    ...card,
    dueAt: card.dueAt.toISOString(),
    lastReviewAt: card.lastReviewAt ? card.lastReviewAt.toISOString() : null,
  }
}

export function deserializeCard(stored: StoredCard): SrsCard {
  return {
    ...stored,
    dueAt: new Date(stored.dueAt),
    lastReviewAt: stored.lastReviewAt ? new Date(stored.lastReviewAt) : null,
  }
}
