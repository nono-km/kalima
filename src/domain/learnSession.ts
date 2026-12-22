// Steps of the daily "Apprendre" session. A new word is first *discovered* (shown open,
// no rating), then quizzed a few steps later with a multiple-choice question whose result
// is its first FSRS review. Words already studied are reviewed with self-rated flashcards.
//
// Discovered-but-not-yet-quizzed words live only in the session: if the session is left
// before their quiz, they stay unseen and come back as new words next time.

import { LEARN_AHEAD_MINUTES, dueEntries, remainingNewToday, unseenEntries, type StudyState } from './queue'
import { isLearningPhase } from './srs'
import type { VocabEntry } from './vocab'

/** Number of other steps between a word's discovery and its quiz. */
export const QUIZ_DELAY_STEPS = 2

export interface PendingQuiz {
  lemmaId: string
  /** The quiz is asked once the session has completed this many steps. */
  askAfterStep: number
}

export interface LearnSessionProgress {
  /** Steps completed in this session (discoveries, quizzes and reviews). */
  completedSteps: number
  pendingQuizzes: PendingQuiz[]
}

export type LearnStep =
  | { kind: 'discover'; entry: VocabEntry }
  | { kind: 'quiz'; entry: VocabEntry }
  | { kind: 'review'; entry: VocabEntry }

export const startLearnSession = (): LearnSessionProgress => ({ completedSteps: 0, pendingQuizzes: [] })

export function nextLearnStep(state: StudyState, progress: LearnSessionProgress, now: Date): LearnStep | null {
  const byId = (id: string) => state.entries.find((entry) => entry.id === id)
  const pendingIds = new Set(progress.pendingQuizzes.map((quiz) => quiz.lemmaId))

  // 1. A quiz whose delay has elapsed.
  const readyQuiz = progress.pendingQuizzes.find((quiz) => quiz.askAfterStep <= progress.completedSteps)
  const readyEntry = readyQuiz && byId(readyQuiz.lemmaId)
  if (readyEntry) return { kind: 'quiz', entry: readyEntry }

  // 2. Reviews due now.
  const [due] = dueEntries(state, now)
  if (due) return { kind: 'review', entry: due }

  // 3. A new word, if the daily quota (counting words discovered in this session) allows it.
  if (remainingNewToday(state, now) - pendingIds.size > 0) {
    const next = unseenEntries(state).find((entry) => !pendingIds.has(entry.id))
    if (next) return { kind: 'discover', entry: next }
  }

  // 4. Remaining quizzes, without waiting for their delay.
  const anyQuiz = progress.pendingQuizzes.map((quiz) => byId(quiz.lemmaId)).find((entry) => entry !== undefined)
  if (anyQuiz) return { kind: 'quiz', entry: anyQuiz }

  // 5. Learning cards due soon (e.g. a word just failed), shown a little early.
  const limit = now.getTime() + LEARN_AHEAD_MINUTES * 60_000
  const upcoming = state.entries
    .filter((entry) => {
      const card = state.cards[entry.id]
      return card !== undefined && isLearningPhase(card) && card.dueAt.getTime() <= limit
    })
    .sort((a, b) => state.cards[a.id].dueAt.getTime() - state.cards[b.id].dueAt.getTime())
  return upcoming[0] ? { kind: 'review', entry: upcoming[0] } : null
}

/** Records the completion of a step; a discovery schedules the word's quiz. */
export function completeLearnStep(progress: LearnSessionProgress, step: LearnStep): LearnSessionProgress {
  const completedSteps = progress.completedSteps + 1
  if (step.kind === 'discover') {
    return {
      completedSteps,
      pendingQuizzes: [...progress.pendingQuizzes, { lemmaId: step.entry.id, askAfterStep: completedSteps + QUIZ_DELAY_STEPS }],
    }
  }
  if (step.kind === 'quiz') {
    return { completedSteps, pendingQuizzes: progress.pendingQuizzes.filter((quiz) => quiz.lemmaId !== step.entry.id) }
  }
  return { ...progress, completedSteps }
}
