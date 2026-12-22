import { useEffect, useState } from 'react'
import { pickMatchingSet } from '../domain/choices'
import {
  completeLearnStep,
  nextLearnStep,
  startLearnSession,
  type LearnSessionProgress,
  type LearnStep,
} from '../domain/learnSession'
import { dueEntries, LEARN_MORE_BATCH, remainingNewToday, unseenEntries, type StudyState } from '../domain/queue'
import { GOAL_PRESETS } from '../domain/settings'
import { previewDueDates, REVIEW_RATINGS, type ReviewRating } from '../domain/srs'
import { studyDayKey } from '../domain/studyDay'
import type { VocabEntry } from '../domain/vocab'
import { FlashCard } from './FlashCard'
import { formatDelay, formatInteger, plural } from './format'
import { MatchingGame } from './games/MatchingGame'
import { MultipleChoice } from './games/MultipleChoice'
import { speakArabic } from './speech'
import { latest, useNow } from './useNow'

const RATING_LABELS: Record<ReviewRating, string> = {
  again: 'À revoir',
  hard: 'Difficile',
  good: 'Correct',
  easy: 'Facile',
}

/** Minimum number of today's new words to offer the end-of-session matching game. */
const MATCHING_MIN_WORDS = 3
const MATCHING_MAX_WORDS = 5

type Mode = 'home' | 'session' | 'matching'

interface LearnScreenProps {
  studyState: StudyState
  lastAnswerAt: Date | null
  mode: Mode
  onModeChange: (mode: Mode) => void
  onAnswer: (lemmaId: string, rating: ReviewRating) => void
  onLearnMore: () => void
  onRaiseGoal: (goal: number) => void
}

export type LearnMode = Mode

export function LearnScreen(props: LearnScreenProps) {
  const { studyState, lastAnswerAt, mode, onModeChange, onAnswer, onLearnMore, onRaiseGoal } = props
  const [progress, setProgress] = useState<LearnSessionProgress>(startLearnSession)
  const [matchingEntries, setMatchingEntries] = useState<VocabEntry[]>([])
  // Which card is due depends on the current time, so it is refreshed after each answer.
  const now = latest(useNow(), lastAnswerAt)
  const step = nextLearnStep(studyState, progress, now)
  const language = studyState.settings.translationLanguage
  const todaysNewWords = newWordsOfDay(studyState, now)

  function startSession() {
    setProgress(startLearnSession())
    onModeChange('session')
  }

  function learnMore() {
    onLearnMore()
    startSession()
  }

  if (mode === 'session' && step) {
    const pending = progress.pendingQuizzes.length
    const remaining = dueEntries(studyState, now).length + 2 * Math.max(0, remainingNewToday(studyState, now) - pending) + pending
    return (
      <LearnSession
        key={`${step.kind}:${step.entry.id}:${progress.completedSteps}`}
        step={step}
        studyState={studyState}
        now={now}
        progress={progress.completedSteps / Math.max(1, progress.completedSteps + remaining)}
        remaining={remaining}
        onComplete={(rating) => {
          if (rating) onAnswer(step.entry.id, rating)
          setProgress((current) => completeLearnStep(current, step))
        }}
        onExit={() => onModeChange('home')}
      />
    )
  }

  function startMatching() {
    setMatchingEntries(pickMatchingSet(todaysNewWords, language, MATCHING_MAX_WORDS))
    onModeChange('matching')
  }

  if (mode === 'matching' && matchingEntries.length > 0) {
    return (
      <section className="session">
        <SessionBar onExit={() => onModeChange('home')} />
        <MatchingGame
          entries={matchingEntries}
          language={language}
          onFinish={() => onModeChange('home')}
        />
      </section>
    )
  }

  const dueCount = dueEntries(studyState, now).length
  const newCount = remainingNewToday(studyState, now)
  const goalExhausted = unseenEntries(studyState).length === 0
  const nextGoal = [...GOAL_PRESETS, studyState.entries.length].find((goal) => goal > studyState.settings.goal)
  const sessionJustEnded = mode === 'session'

  return (
    <section className="today">
      {step ? (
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
            {sessionJustEnded ? 'Continuer' : 'Commencer la session'}
          </button>
        </>
      ) : (
        <>
          <p className="today-summary today-summary-large">
            {sessionJustEnded ? 'Session terminée.' : 'Objectif du jour atteint.'}
          </p>
          <p className="today-detail">Les cartes étudiées reviendront au bon moment pour votre mémoire.</p>

          <div className="today-actions">
            {todaysNewWords.length >= MATCHING_MIN_WORDS && (
              <button type="button" className="key key-secondary" onClick={startMatching}>
                Associer les mots du jour
              </button>
            )}
            {!goalExhausted && (
              <>
                <button type="button" className="key key-primary" onClick={learnMore}>
                  Apprendre {LEARN_MORE_BATCH} mots de plus
                </button>
                <p className="today-note">Chaque nouveau mot ajoute quelques révisions les jours suivants.</p>
              </>
            )}
            {goalExhausted && nextGoal && (
              <>
                <p className="today-note">
                  Vous avez découvert les {formatInteger(studyState.settings.goal)} mots de votre objectif.
                </p>
                <button type="button" className="key key-primary" onClick={() => onRaiseGoal(nextGoal)}>
                  Passer à {formatInteger(nextGoal)} mots
                </button>
              </>
            )}
          </div>
        </>
      )}
    </section>
  )
}

/** Entries introduced today (first review today), oldest first. */
function newWordsOfDay(studyState: StudyState, now: Date): VocabEntry[] {
  const today = studyDayKey(now)
  const ids = new Set(
    studyState.reviewLog.filter((log) => log.wasNew && studyDayKey(new Date(log.reviewedAt)) === today).map((log) => log.lemmaId),
  )
  return studyState.entries.filter((entry) => ids.has(entry.id))
}

function SessionBar({ onExit, progress, remaining }: { onExit: () => void; progress?: number; remaining?: number }) {
  return (
    <header className="session-bar">
      <button type="button" className="icon-button" onClick={onExit} aria-label="Quitter la session">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
      {progress !== undefined ? (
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
      ) : (
        <span />
      )}
      {remaining !== undefined && (
        <span className="session-remaining" aria-label={`Environ ${remaining} étapes restantes`}>
          {formatInteger(remaining)}
        </span>
      )}
    </header>
  )
}

export { SessionBar }

interface LearnSessionProps {
  step: LearnStep
  studyState: StudyState
  now: Date
  progress: number
  remaining: number
  /** Called when the step is done; a rating is given for quizzes and reviews. */
  onComplete: (rating?: ReviewRating) => void
  onExit: () => void
}

function LearnSession({ step, studyState, now, progress, remaining, onComplete, onExit }: LearnSessionProps) {
  const { settings } = studyState
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    if (step.kind === 'quiz') return // the quiz handles its own keys
    function onKeyDown(event: KeyboardEvent) {
      if (event.target instanceof HTMLElement && event.target.closest('details, input, select')) return
      if (event.key === 'Escape') onExit()
      else if (event.key === 'l' || event.key === 'L') speakArabic(step.entry.lemma)
      else if (step.kind === 'discover' && (event.key === ' ' || event.key === 'Enter')) {
        event.preventDefault()
        onComplete()
      } else if (!revealed && (event.key === ' ' || event.key === 'Enter')) {
        event.preventDefault()
        setRevealed(true)
      } else if (revealed && ['1', '2', '3', '4'].includes(event.key)) {
        onComplete(REVIEW_RATINGS[Number(event.key) - 1])
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [step, revealed, onComplete, onExit])

  return (
    <section className="session">
      <SessionBar onExit={onExit} progress={progress} remaining={remaining} />

      {step.kind === 'quiz' ? (
        <MultipleChoice
          entry={step.entry}
          pool={studyState.entries}
          language={settings.translationLanguage}
          showTransliteration={settings.showTransliteration}
          onDone={(correct) => onComplete(correct ? 'good' : 'again')}
        />
      ) : step.kind === 'discover' ? (
        <>
          <FlashCard
            entry={step.entry}
            language={settings.translationLanguage}
            showTransliteration={settings.showTransliteration}
            revealed
            onReveal={() => {}}
            badge="Nouveau mot"
          />
          <div className="session-actions">
            <button type="button" className="key key-primary" onClick={() => onComplete()}>
              Je retiens
            </button>
          </div>
        </>
      ) : (
        <ReviewCard step={step} studyState={studyState} now={now} revealed={revealed} onReveal={() => setRevealed(true)} onRate={onComplete} />
      )}
    </section>
  )
}

interface ReviewCardProps {
  step: LearnStep
  studyState: StudyState
  now: Date
  revealed: boolean
  onReveal: () => void
  onRate: (rating: ReviewRating) => void
}

function ReviewCard({ step, studyState, now, revealed, onReveal, onRate }: ReviewCardProps) {
  const dueDates = previewDueDates(studyState.cards[step.entry.id], now)
  return (
    <>
      <FlashCard
        entry={step.entry}
        language={studyState.settings.translationLanguage}
        showTransliteration={studyState.settings.showTransliteration}
        revealed={revealed}
        onReveal={onReveal}
      />
      <div className="session-actions">
        {revealed ? (
          <div className="ratings" role="group" aria-label="Évaluer votre réponse">
            {REVIEW_RATINGS.map((rating, index) => (
              <button
                key={rating}
                type="button"
                className={`key rating ${rating === 'good' ? 'key-primary' : 'key-secondary'} rating-${rating}`}
                onClick={() => onRate(rating)}
                aria-keyshortcuts={String(index + 1)}
              >
                <span className="rating-label">{RATING_LABELS[rating]}</span>
                <span className="rating-delay">{formatDelay(now, dueDates[rating])}</span>
              </button>
            ))}
          </div>
        ) : (
          <button type="button" className="key key-primary" onClick={onReveal} aria-keyshortcuts="Space">
            Afficher la réponse
          </button>
        )}
      </div>
    </>
  )
}
