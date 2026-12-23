// Merges the progress of two devices (local and cloud copies) without losing reviews.
//
// - Review history: union of both logs (duplicates removed), by date.
// - Cards: for each word, the state from its most recent review wins. FSRS state is a
//   chain of reviews, so it cannot be "added"; the latest chain is the best estimate.
// - Settings: the most recently changed copy wins.
// - "Learn more" batches: the largest allowance per day.

import type { SrsCard } from '../domain/srs'
import type { AppData } from './appData'

const reviewTime = (card: SrsCard): number => card.lastReviewAt?.getTime() ?? Number.NEGATIVE_INFINITY

function newerCard(a: SrsCard, b: SrsCard): SrsCard {
  if (reviewTime(a) !== reviewTime(b)) return reviewTime(a) > reviewTime(b) ? a : b
  return b.reps > a.reps ? b : a
}

/** `local` wins every tie, so merging data with itself returns the same content. */
export function mergeAppData(local: AppData, remote: AppData): AppData {
  const cards = { ...remote.cards, ...local.cards }
  for (const [id, remoteCard] of Object.entries(remote.cards)) {
    const localCard = local.cards[id]
    if (localCard) cards[id] = newerCard(localCard, remoteCard)
  }

  const logKey = (log: AppData['reviewLog'][number]) => `${log.lemmaId}|${log.reviewedAt}|${log.rating}`
  const seen = new Set(local.reviewLog.map(logKey))
  const reviewLog = [...local.reviewLog, ...remote.reviewLog.filter((log) => !seen.has(logKey(log)))].sort(
    (a, b) => Date.parse(a.reviewedAt) - Date.parse(b.reviewedAt),
  )

  const remoteSettingsNewer =
    remote.settingsUpdatedAt !== null &&
    (local.settingsUpdatedAt === null || Date.parse(remote.settingsUpdatedAt) > Date.parse(local.settingsUpdatedAt))

  const extraNewCards = { ...remote.extraNewCards, ...local.extraNewCards }
  for (const [day, extra] of Object.entries(remote.extraNewCards)) {
    extraNewCards[day] = Math.max(extra, local.extraNewCards[day] ?? 0)
  }

  return {
    settings: remoteSettingsNewer ? remote.settings : local.settings,
    settingsUpdatedAt: remoteSettingsNewer ? remote.settingsUpdatedAt : local.settingsUpdatedAt,
    cards,
    reviewLog,
    extraNewCards,
  }
}
