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
import { studyStreak, summarizeProgress } from '../domain/progress'
import { GOAL_PRESETS } from '../domain/settings'
import { previewDueDates, REVIEW_RATINGS, type ReviewRating } from '../domain/srs'
import { studyDayKey } from '../domain/studyDay'
import type { VocabEntry } from '../domain/vocab'
import { FlashCard } from './FlashCard'
import { MatchingGame } from './games/MatchingGame'
import { MultipleChoice } from './games/MultipleChoice'
import { useI18n } from './i18n'
import { SessionBar } from './SessionBar'
import { speakArabic } from './speech'
import { latest, useNow } from './useNow'

/** Minimum number of today's new words to offer the end-of-session matching game. */
const MATCHING_MIN_WORDS = 3
const MATCHING_MAX_WORDS = 5

export type LearnMode = 'home' | 'session' | 'matching'

interface LearnScreenProps {
  studyState: StudyState
  lastAnswerAt: Date | null
  mode: LearnMode
  onModeChange: (mode: LearnMode) => void
  onAnswer: (lemmaId: string, rating: ReviewRating) => void
  onLearnMore: () => void
  onRaiseGoal: (goal: number) => void
}

export function LearnScreen(props: LearnScreenProps) {
  const { studyState, lastAnswerAt, mode, onModeChange, onAnswer, onLearnMore, onRaiseGoal } = props
  const { t, language, format } = useI18n()
  const [progress, setProgress] = useState<LearnSessionProgress>(startLearnSession)
  const [matchingEntries, setMatchingEntries] = useState<VocabEntry[]>([])
  // Which card is due depends on the current time, so it is refreshed after each answer.
  const now = latest(useNow(), lastAnswerAt)
  const step = nextLearnStep(studyState, progress, now)
  const todaysNewWords = newWordsOfDay(studyState, now)

  function startSession() {
    setProgress(startLearnSession())
    onModeChange('session')
  }

  function learnMore() {
    onLearnMore()
    startSession()
  }

  function startMatching() {
    setMatchingEntries(pickMatchingSet(todaysNewWords, language, MATCHING_MAX_WORDS))
    onModeChange('matching')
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

  if (mode === 'matching' && matchingEntries.length > 0) {
    return (
      <section className="session">
        <SessionBar onExit={() => onModeChange('home')} />
        <MatchingGame entries={matchingEntries} onFinish={() => onModeChange('home')} />
      </section>
    )
  }

  const dueCount = dueEntries(studyState, now).length
  const newCount = remainingNewToday(studyState, now)
  const goalExhausted = unseenEntries(studyState).length === 0
  const nextGoal = [...GOAL_PRESETS, studyState.entries.length].find((goal) => goal > studyState.settings.goal)

  const actions = (
    <div className="today-actions">
      {step ? (
        <button type="button" className="key key-primary" onClick={startSession}>
          {t.learn.start}
        </button>
      ) : (
        <>
          {todaysNewWords.length >= MATCHING_MIN_WORDS && (
            <button type="button" className="key key-secondary" onClick={startMatching}>
              {t.learn.matchToday}
            </button>
          )}
          {!goalExhausted && (
            <>
              <button type="button" className="key key-primary" onClick={learnMore}>
                {t.learn.learnMore(LEARN_MORE_BATCH)}
              </button>
              <p className="today-note">{t.learn.learnMoreNote}</p>
            </>
          )}
          {goalExhausted && nextGoal && (
            <>
              <p className="today-note">{t.learn.goalDiscovered(studyState.settings.goal)}</p>
              <button type="button" className="key key-primary" onClick={() => onRaiseGoal(nextGoal)}>
                {t.learn.raiseGoal(nextGoal)}
              </button>
            </>
          )}
        </>
      )}
    </div>
  )

  const summary = summarizeProgress(studyState, now)
  const goal = summary.goalBreakdown
  const discovered = goal.acquired + goal.learning
  const streak = (
    <p className="streak">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 .3 1.6 1.2 2.6 2.5 3C12 8.5 11 6 12 3z" />
      </svg>
      {t.learn.streak(studyStreak(studyState, now))}
    </p>
  )

  if (studyState.settings.style === 'minimal') {
    const share = (count: number) => `${(count / summary.goal) * 100}%`
    return (
      <section className="today today-minimal">
        {streak}
        {step ? (
          <>
            <p className="hero-number">{format.integer(dueCount + newCount)}</p>
            <p className="today-summary">{t.learn.todaySummary(dueCount, newCount)}</p>
          </>
        ) : (
          <>
            <p className="today-summary today-summary-large">{mode === 'session' ? t.learn.sessionDone : t.learn.dayDone}</p>
            <p className="today-detail">{t.learn.dayDoneDetail}</p>
          </>
        )}
        <div className="today-goal">
          <div className="goal-bar" role="img" aria-label={t.learn.goalProgress(discovered, summary.goal)}>
            <span className="goal-bar-acquired" style={{ width: share(goal.acquired) }} />
            <span className="goal-bar-learning" style={{ width: share(goal.learning) }} />
          </div>
          <p className="today-goal-label">{t.learn.goalProgress(discovered, summary.goal)}</p>
          <p className="today-goal-label">{t.learn.goalCoverage(summary.goalCoveragePct)}</p>
        </div>
        {actions}
      </section>
    )
  }

  return (
    <section className="today home">
      <header className="home-header">
        <p className="home-brand">Kalima</p>
        {streak}
      </header>

      {step ? (
        <article className="hero-card">
          <p className="hero-kicker">{step.kind === 'discover' ? t.learn.nextNewWord : t.learn.nextReview}</p>
          <p className="hero-word" lang="ar" dir="rtl">
            {step.entry.lemma}
          </p>
          {dueCount + newCount === 0 ? (
            <p className="hero-soon">{t.learn.todaySummary(0, 0)}</p>
          ) : (
            <dl className="plan">
              <div>
                <dt>{t.learn.planReviews}</dt>
                <dd>{format.integer(dueCount)}</dd>
              </div>
              <div>
                <dt>{t.learn.planNew(newCount)}</dt>
                <dd>{format.integer(newCount)}</dd>
              </div>
            </dl>
          )}
        </article>
      ) : (
        <article className="hero-card hero-card-done">
          <svg className="hero-check" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
          <p className="today-summary-large">{mode === 'session' ? t.learn.sessionDone : t.learn.dayDone}</p>
          <p className="today-detail">{t.learn.dayDoneDetail}</p>
        </article>
      )}

      <section className="goal-card">
        <svg className="goal-ring" viewBox="0 0 44 44" role="img" aria-label={t.learn.goalProgress(discovered, summary.goal)}>
          <circle className="goal-ring-track" cx="22" cy="22" r="18" pathLength="100" />
          <circle
            className="goal-ring-learning"
            cx="22"
            cy="22"
            r="18"
            pathLength="100"
            strokeDasharray={`${(discovered / summary.goal) * 100} 100`}
          />
          <circle
            className="goal-ring-acquired"
            cx="22"
            cy="22"
            r="18"
            pathLength="100"
            strokeDasharray={`${(goal.acquired / summary.goal) * 100} 100`}
          />
        </svg>
        <div>
          <p className="goal-title">{t.learn.goalProgress(discovered, summary.goal)}</p>
          <p className="goal-detail">{t.learn.goalCoverage(summary.goalCoveragePct)}</p>
        </div>
      </section>

      {actions}
    </section>
  )
}

/** Entries introduced today (first review today), by rank. */
function newWordsOfDay(studyState: StudyState, now: Date): VocabEntry[] {
  const today = studyDayKey(now)
  const ids = new Set(
    studyState.reviewLog.filter((log) => log.wasNew && studyDayKey(new Date(log.reviewedAt)) === today).map((log) => log.lemmaId),
  )
  return studyState.entries.filter((entry) => ids.has(entry.id))
}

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
  const { t } = useI18n()
  const { settings } = studyState
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    if (step.kind === 'quiz') return // the quiz handles its own keys
    function onKeyDown(event: KeyboardEvent) {
      if (event.target instanceof HTMLElement && event.target.closest('details, input, select')) return
      const confirmKey = event.key === ' ' || event.key === 'Enter'
      if (event.key === 'Escape') onExit()
      else if (event.key === 'l' || event.key === 'L') speakArabic(step.entry.lemma)
      else if (!revealed && confirmKey) {
        event.preventDefault()
        setRevealed(true)
      } else if (revealed && step.kind === 'discover' && confirmKey) {
        event.preventDefault()
        onComplete()
      } else if (revealed && step.kind === 'review' && ['1', '2', '3', '4'].includes(event.key)) {
        onComplete(REVIEW_RATINGS[Number(event.key) - 1])
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [step, revealed, onComplete, onExit])

  if (step.kind === 'quiz') {
    return (
      <section className="session">
        <SessionBar onExit={onExit} progress={progress} remaining={remaining} />
        <MultipleChoice
          entry={step.entry}
          pool={studyState.entries}
          showTransliteration={settings.showTransliteration}
          onDone={(correct) => onComplete(correct ? 'good' : 'again')}
        />
      </section>
    )
  }

  const dueDates = step.kind === 'review' ? previewDueDates(studyState.cards[step.entry.id], now) : null
  return (
    <section className="session">
      <SessionBar onExit={onExit} progress={progress} remaining={remaining} />
      <FlashCard
        entry={step.entry}
        showTransliteration={settings.showTransliteration}
        revealed={revealed}
        onReveal={() => setRevealed(true)}
        badge={step.kind === 'discover' ? t.card.newWord : undefined}
      />
      <div className="session-actions">
        {!revealed ? (
          <button type="button" className="key key-primary" onClick={() => setRevealed(true)} aria-keyshortcuts="Space">
            {t.common.showAnswer}
          </button>
        ) : dueDates ? (
          <RatingKeys now={now} dueDates={dueDates} onRate={onComplete} />
        ) : (
          <button type="button" className="key key-primary" onClick={() => onComplete()}>
            {t.learn.remember}
          </button>
        )}
      </div>
    </section>
  )
}

function RatingKeys({ now, dueDates, onRate }: { now: Date; dueDates: Record<ReviewRating, Date>; onRate: (rating: ReviewRating) => void }) {
  const { t, format } = useI18n()
  return (
    <div className="ratings" role="group" aria-label={t.learn.rateAnswer}>
      {REVIEW_RATINGS.map((rating, index) => (
        <button
          key={rating}
          type="button"
          className={`key rating ${rating === 'good' ? 'key-primary' : 'key-secondary'} rating-${rating}`}
          onClick={() => onRate(rating)}
          aria-keyshortcuts={String(index + 1)}
        >
          <span className="rating-label">{t.learn.ratings[rating]}</span>
          <span className="rating-delay">{format.delay(now, dueDates[rating])}</span>
        </button>
      ))}
    </div>
  )
}
