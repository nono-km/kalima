import { useEffect, useState } from 'react'
import { dueEntries, getNextCard, remainingNewToday, type StudyState } from '../domain/queue'
import { previewDueDates, REVIEW_RATINGS, type ReviewRating } from '../domain/srs'
import { FlashCard } from './FlashCard'
import { speakArabic } from './speech'
import { formatDelay, formatInteger, plural } from './format'
import { latest, useNow } from './useNow'

const RATING_LABELS: Record<ReviewRating, string> = {
  again: 'À revoir',
  hard: 'Difficile',
  good: 'Correct',
  easy: 'Facile',
}

interface ReviewScreenProps {
  studyState: StudyState
  lastAnswerAt: Date | null
  inSession: boolean
  onSessionChange: (inSession: boolean) => void
  onAnswer: (lemmaId: string, rating: ReviewRating) => void
}

export function ReviewScreen({ studyState, lastAnswerAt, inSession, onSessionChange, onAnswer }: ReviewScreenProps) {
  // Answers given since the session started, for the progress bar and the end screen.
  const [answeredInSession, setAnsweredInSession] = useState(0)
  // Which card is due depends on the current time, so it is refreshed after each answer.
  const now = latest(useNow(), lastAnswerAt)
  const dueCount = dueEntries(studyState, now).length
  const newCount = remainingNewToday(studyState, now)
  const next = getNextCard(studyState, now)

  function startSession() {
    setAnsweredInSession(0)
    onSessionChange(true)
  }

  if (inSession && next) {
    const remaining = dueCount + newCount
    return (
      <Session
        key={next.entry.id + studyState.reviewLog.length}
        studyState={studyState}
        now={now}
        next={next.entry}
        remaining={remaining}
        progress={answeredInSession / Math.max(1, answeredInSession + remaining)}
        onAnswer={(lemmaId, rating) => {
          setAnsweredInSession((count) => count + 1)
          onAnswer(lemmaId, rating)
        }}
        onExit={() => onSessionChange(false)}
      />
    )
  }

  if (inSession) {
    return (
      <section className="today">
        <p className="hero-number">{formatInteger(answeredInSession)}</p>
        <p className="today-summary">{answeredInSession > 1 ? 'réponses, session terminée.' : 'réponse, session terminée.'}</p>
        <p className="today-detail">Les prochaines cartes reviendront au bon moment pour votre mémoire.</p>
        <button type="button" className="key key-secondary" onClick={() => onSessionChange(false)}>
          Fermer
        </button>
      </section>
    )
  }

  return (
    <section className="today">
      {next ? (
        <>
          <p className="hero-number">{formatInteger(dueCount + newCount)}</p>
          <p className="today-summary">
            {dueCount > 0 && <span>{plural(dueCount, 'carte')} à réviser</span>}
            {dueCount > 0 && newCount > 0 && <span> et </span>}
            {newCount > 0 && <span>{plural(newCount, 'nouveau mot', 'nouveaux mots')}</span>}
            {dueCount === 0 && newCount === 0 && <span>Quelques cartes à revoir dans un instant</span>}
            <span> aujourd’hui.</span>
          </p>
          <button type="button" className="key key-primary" onClick={startSession}>
            Commencer la session
          </button>
        </>
      ) : (
        <>
          <p className="today-summary today-summary-large">Rien à réviser pour le moment.</p>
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
  remaining: number
  progress: number
  onAnswer: (lemmaId: string, rating: ReviewRating) => void
  onExit: () => void
}

function Session({ studyState, now, next, remaining, progress, onAnswer, onExit }: SessionProps) {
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
      } else if (revealed && (event.key === 'l' || event.key === 'L')) {
        speakArabic(next.lemma)
      } else if (event.key === 'Escape') {
        onExit()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [revealed, next.id, next.lemma, onAnswer, onExit])

  return (
    <section className="session">
      <header className="session-bar">
        <button type="button" className="icon-button" onClick={onExit} aria-label="Quitter la session">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        <div
          className="session-progress"
          role="progressbar"
          aria-label="Progression de la session"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
        >
          <span style={{ width: `${progress * 100}%` }} />
        </div>
        <span className="session-remaining" aria-label={`${remaining} cartes restantes`}>
          {formatInteger(remaining)}
        </span>
      </header>

      <FlashCard
        entry={next}
        language={studyState.settings.translationLanguage}
        showTransliteration={studyState.settings.showTransliteration}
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
                className={`key rating ${rating === 'good' ? 'key-primary' : 'key-secondary'} rating-${rating}`}
                onClick={() => onAnswer(next.id, rating)}
                aria-keyshortcuts={String(index + 1)}
              >
                <span className="rating-label">{RATING_LABELS[rating]}</span>
                <span className="rating-delay">{formatDelay(now, dueDates[rating])}</span>
              </button>
            ))}
          </div>
        ) : (
          <button type="button" className="key key-primary" onClick={() => setRevealed(true)} aria-keyshortcuts="Space">
            Afficher la réponse
          </button>
        )}
      </div>
    </section>
  )
}
