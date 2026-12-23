import { useCallback, useEffect, useMemo, useState } from 'react'
import { addLearnMoreBatch, type StudyState } from '../domain/queue'
import type { Settings } from '../domain/settings'
import { reviewCard, type ReviewRating } from '../domain/srs'
import type { AppData, AppDataRepository } from '../storage/appData'
import { dataset } from './vocabulary'

/** Owns the user data: loads it once, saves it after every change. */
export function useAppData(repository: AppDataRepository) {
  const [data, setData] = useState<AppData>(() => repository.load())
  // Time of the last answer: lets screens pick the next card without waiting for a clock tick.
  const [lastAnswerAt, setLastAnswerAt] = useState<Date | null>(null)

  useEffect(() => {
    repository.save(data)
  }, [data, repository])

  const answer = useCallback((lemmaId: string, rating: ReviewRating) => {
    const now = new Date()
    setLastAnswerAt(now)
    setData((current) => {
      const { card, log } = reviewCard(lemmaId, current.cards[lemmaId], rating, now)
      return { ...current, cards: { ...current.cards, [lemmaId]: card }, reviewLog: [...current.reviewLog, log] }
    })
  }, [])

  const updateSettings = useCallback((changes: Partial<Settings>) => {
    setData((current) => ({
      ...current,
      settings: { ...current.settings, ...changes },
      settingsUpdatedAt: new Date().toISOString(),
    }))
  }, [])

  /** Allows one more batch of new words today. */
  const learnMore = useCallback(() => {
    setData((current) => ({
      ...current,
      extraNewCards: addLearnMoreBatch({ entries: dataset.entries, ...current }, new Date()),
    }))
  }, [])

  const studyState: StudyState = useMemo(() => ({ entries: dataset.entries, ...data }), [data])

  return { data, studyState, lastAnswerAt, answer, learnMore, updateSettings, replaceData: setData }
}
