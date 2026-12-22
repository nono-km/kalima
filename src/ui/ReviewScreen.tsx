import { useEffect, useState } from 'react'
import { dueEntries, getNextCard, remainingNewToday, type StudyState } from '../domain/queue'
import { previewDueDates, REVIEW_RATINGS, type ReviewRating } from '../domain/srs'
import { FlashCard } from './FlashCard'
import { latest, useNow } from './useNow'
import { formatDelay, plural } from './format'

const RATING_LABELS: Record<ReviewRating, string> = {
  again: 'À revoir',
  hard: 'Difficile',
  good: 'Correct',
  easy: 'Facile',
}

interface ReviewScreenProps {
  studyState: StudyState
  lastAnswerAt: Date | null
  onAnswer: (lemmaId: string, rating: ReviewRating) => void
}

export function ReviewScreen({ studyState, lastAnswerAt, onAnswer }: ReviewScreenProps) {
  const [inSession, setInSession] = useState(false)
  // Which card is due depends on the current time, so it is refreshed after each answer.
  const now = latest(useNow(), lastAnswerAt)
  const dueCount = dueEntries(studyState, now).length
  const newCount = remainingNewToday(studyState, now)
  const next = getNextCard(studyState, now)

  if (inSession && next) {
    return (
      <Session
        key={next.entry.id + studyState.reviewLog.length}
        studyState={studyState}
        now={now}
        next={next.entry}
        dueCount={dueCount}
        newCount={newCount}
        onAnswer={onAnswer}
        onExit={() => setInSession(false)}
      />
    )
  }

  return (
    <section className="today">
      {next ? (
        <>
          <p className="today-summary">
            {dueCount > 0 && <span>{plural(dueCount, 'carte')} à réviser</span>}
            {dueCount > 0 && newCount > 0 && <span> et </span>}
            {newCount > 0 && <span>{plural(newCount, 'nouveau mot', 'nouveaux mots')}</span>}
            {dueCount === 0 && newCount === 0 && <span>Quelques cartes en cours d’apprentissage</span>}
            <span> aujourd’hui.</span>
          </p>
          <button type="button" className="button-primary" onClick={() => setInSession(true)}>
            {inSession ? 'Continuer la session' : 'Commencer la session'}
          </button>
        </>
      ) : (
        <>
          <p className="today-summary">{inSession ? 'Session terminée.' : 'Rien à réviser pour le moment.'}</p>
          <p className="today-detail">
            {studyState.reviewLog.length === 0
              ? 'Augmentez l’objectif dans les réglages pour ajouter des mots.'
              : 'Revenez demain : les prochaines cartes arriveront au bon moment pour votre mémoire.'}
          </p>
        </>
      )}
    </section>
  )
}

interface SessionProps {
  studyState: StudyState
  now: Date
  next: StudyState['entries'][number]
  dueCount: number
  newCount: number
  onAnswer: (lemmaId: string, rating: ReviewRating) => void
  onExit: () => void
}

function Session({ studyState, now, next, dueCount, newCount, onAnswer, onExit }: SessionProps) {
  const [revealed, setRevealed] = useState(false)
  const dueDates = previewDueDates(studyState.cards[next.id], now)

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.target instanceof HTMLElement && event.target.closest('details, input, select')) return
      if (!revealed && (event.key === ' ' || event.key === 'Enter')) {
        event.preventDefault()
        setRevealed(true)
      } else if (revealed && ['1', '2', '3', '4'].includes(event.key)) {
        onAnswer(next.id, REVIEW_RATINGS[Number(event.key) - 1])
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [revealed, next.id, onAnswer])

  return (
    <section className="session">
      <header className="session-bar">
        <span className="session-counts">
          {dueCount > 0 && <span>{plural(dueCount, 'à réviser', 'à réviser')}</span>}
          {newCount > 0 && <span>{plural(newCount, 'nouveau', 'nouveaux')}</span>}
          {dueCount === 0 && newCount === 0 && <span>Cartes à revoir avant la fin</span>}
        </span>
        <button type="button" className="button-quiet" onClick={onExit}>
          Pause
        </button>
      </header>

      <FlashCard
        entry={next}
        language={studyState.settings.translationLanguage}
        revealed={revealed}
        onReveal={() => setRevealed(true)}
      />

      <div className="session-actions">
        {revealed ? (
          <div className="ratings" role="group" aria-label="Évaluer votre réponse">
            {REVIEW_RATINGS.map((rating, index) => (
              <button
                key={rating}
                type="button"
                className={`rating rating-${rating}`}
                onClick={() => onAnswer(next.id, rating)}
                aria-keyshortcuts={String(index + 1)}
              >
                <span className="rating-label">{RATING_LABELS[rating]}</span>
                <span className="rating-delay">{formatDelay(now, dueDates[rating])}</span>
              </button>
            ))}
          </div>
        ) : (
          <button type="button" className="button-primary" onClick={() => setRevealed(true)} aria-keyshortcuts="Space">
            Afficher la réponse
          </button>
        )}
      </div>
    </section>
  )
}
