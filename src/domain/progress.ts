// Progress indicators shown on the dashboard. Definitions (see README):
// - studied: the card has been answered at least once
// - acquired: FSRS stability ≥ 21 days (see ACQUIRED_STABILITY_DAYS)
// - learning: studied but not acquired yet
// Coverage figures are *theoretical lexical coverage*, not understanding.

import { dueEntries, remainingNewToday, type StudyState } from './queue'
import { isAcquired } from './srs'
import { studyDayKey, studyDayStart } from './studyDay'

export interface ProgressSummary {
  goal: number
  studied: number
  learning: number
  acquired: number
  /** Entries within the goal never studied yet. */
  notStarted: number
  /** Same split as acquired/learning/notStarted, restricted to entries within the goal. */
  goalBreakdown: { acquired: number; learning: number; notStarted: number }
  dueToday: number
  newToday: number
  /** Theoretical lexical coverage of acquired lemmas, in percent. */
  acquiredCoveragePct: number
  /** Theoretical lexical coverage reached if the whole goal is acquired, in percent. */
  goalCoveragePct: number
}

export function summarizeProgress(state: StudyState, now: Date): ProgressSummary {
  const goalEntries = state.entries.filter((entry) => entry.rank <= state.settings.goal)
  let studied = 0
  let acquired = 0
  let acquiredCoveragePct = 0
  const goalBreakdown = { acquired: 0, learning: 0, notStarted: 0 }

  for (const entry of state.entries) {
    const card = state.cards[entry.id]
    const inGoal = entry.rank <= state.settings.goal
    if (!card) {
      if (inGoal) goalBreakdown.notStarted += 1
      continue
    }
    studied += 1
    if (isAcquired(card)) {
      acquired += 1
      acquiredCoveragePct += entry.coverageSharePct
      if (inGoal) goalBreakdown.acquired += 1
    } else if (inGoal) {
      goalBreakdown.learning += 1
    }
  }

  return {
    goal: goalEntries.length,
    studied,
    learning: studied - acquired,
    acquired,
    notStarted: goalBreakdown.notStarted,
    goalBreakdown,
    dueToday: dueEntries(state, now).length,
    newToday: remainingNewToday(state, now),
    acquiredCoveragePct,
    goalCoveragePct: goalEntries.reduce((sum, entry) => sum + entry.coverageSharePct, 0),
  }
}

export interface DailyActivity {
  day: string // YYYY-MM-DD
  reviews: number
}

/** Number of answers per study day over the last `days` days, oldest first, zero-filled. */
export function dailyActivity(state: StudyState, now: Date, days: number): DailyActivity[] {
  const counts = new Map<string, number>()
  for (const log of state.reviewLog) {
    const key = studyDayKey(new Date(log.reviewedAt))
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }

  const result: DailyActivity[] = []
  const cursor = studyDayStart(now)
  cursor.setDate(cursor.getDate() - (days - 1))
  for (let i = 0; i < days; i += 1) {
    const key = studyDayKey(cursor)
    result.push({ day: key, reviews: counts.get(key) ?? 0 })
    cursor.setDate(cursor.getDate() + 1)
  }
  return result
}

/**
 * Consecutive study days with at least one answer, ending today. A streak not yet
 * extended today still counts until the day is over (yesterday's run is kept).
 */
export function studyStreak(state: StudyState, now: Date): number {
  const days = new Set(state.reviewLog.map((log) => studyDayKey(new Date(log.reviewedAt))))
  const cursor = studyDayStart(now)
  if (!days.has(studyDayKey(cursor))) cursor.setDate(cursor.getDate() - 1)
  let streak = 0
  while (days.has(studyDayKey(cursor))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}
