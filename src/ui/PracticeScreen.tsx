import { useState } from 'react'
import {
  MIN_WORDS,
  PRACTICE_MODES,
  PRACTICE_SETS,
  practiceEntries,
  practiceRound,
  type PracticeMode,
  type PracticeSet,
} from '../domain/practice'
import type { StudyState } from '../domain/queue'
import type { VocabEntry } from '../domain/vocab'
import { FlashCard } from './FlashCard'
import { ListeningChoice } from './games/ListeningChoice'
import { MatchingGame } from './games/MatchingGame'
import { MultipleChoice } from './games/MultipleChoice'
import { useI18n } from './i18n'
import { SessionBar } from './SessionBar'
import { isSpeechSupported } from './speech'
import { useNow } from './useNow'

interface Round {
  mode: PracticeMode
  queue: VocabEntry[]
  index: number
  correct: number
  answered: number
}

interface PracticeScreenProps {
  studyState: StudyState
  inRound: boolean
  onRoundChange: (inRound: boolean) => void
}

export function PracticeScreen({ studyState, inRound, onRoundChange }: PracticeScreenProps) {
  const { t, format } = useI18n()
  const now = useNow()
  const [set, setSet] = useState<PracticeSet>('learning')
  const [mode, setMode] = useState<PracticeMode>('choice')
  const [round, setRound] = useState<Round | null>(null)
  const pool = practiceEntries(studyState, set, now)
  const available = PRACTICE_MODES.filter((m) => m !== 'listening' || isSpeechSupported())
  const enough = pool.length >= MIN_WORDS[mode]

  function start() {
    setRound({ mode, queue: practiceRound(pool, mode), index: 0, correct: 0, answered: 0 })
    onRoundChange(true)
  }

  function answer(correct: boolean, requeue = false) {
    setRound((current) => {
      if (!current) return current
      const entry = current.queue[current.index]
      // In flashcards, a word not known comes back once at the end of the round.
      const queue = requeue && !current.queue.slice(current.index + 1).includes(entry) ? [...current.queue, entry] : current.queue
      return {
        ...current,
        queue,
        index: current.index + 1,
        correct: current.correct + (correct ? 1 : 0),
        answered: current.answered + 1,
      }
    })
  }

  if (inRound && round) {
    const exit = () => onRoundChange(false)
    const finished = round.mode === 'matching' ? round.index > 0 : round.index >= round.queue.length
    if (finished) {
      return (
        <section className="today">
          <p className="hero-number">
            {round.mode === 'matching' ? format.integer(round.queue.length) : `${round.correct}/${round.answered}`}
          </p>
          <p className="today-summary">
            {round.mode === 'matching' ? t.practice.matchedWords : t.practice.correctAnswers} {t.practice.noScheduleChange}
          </p>
          <div className="today-actions">
            <button type="button" className="key key-primary" onClick={start}>
              {t.practice.restart}
            </button>
            <button type="button" className="key key-secondary" onClick={exit}>
              {t.practice.changeExercise}
            </button>
          </div>
        </section>
      )
    }

    const entry = round.queue[round.index]
    const step = `${round.index}:${entry.id}`
    return (
      <section className="session">
        <SessionBar
          onExit={exit}
          progress={round.mode === 'matching' ? undefined : round.index / round.queue.length}
          remaining={round.mode === 'matching' ? undefined : round.queue.length - round.index}
        />
        {round.mode === 'matching' && (
          <MatchingGame entries={round.queue} onFinish={() => answer(true)} />
        )}
        {round.mode === 'choice' && (
          <MultipleChoice
            key={step}
            entry={entry}
            pool={studyState.entries}
            showTransliteration={studyState.settings.showTransliteration}
            onDone={(correct) => answer(correct)}
          />
        )}
        {round.mode === 'listening' && (
          <ListeningChoice
            key={step}
            entry={entry}
            pool={studyState.entries}
            onDone={(correct) => answer(correct)}
          />
        )}
        {round.mode === 'flashcards' && (
          <PracticeCard key={step} entry={entry} studyState={studyState} onAnswer={(known) => answer(known, !known)} />
        )}
      </section>
    )
  }

  return (
    <section className="practice">
      <p className="practice-intro">
        {t.practice.intro}
      </p>

      <div className="field">
        <fieldset className="field-set">
          <legend>{t.practice.whichWords}</legend>
          <div className="option-grid">
            {PRACTICE_SETS.map((value) => {
              const count = practiceEntries(studyState, value, now).length
              return (
                <label key={value} className="choice choice-wide">
                  <input type="radio" name="practice-set" checked={set === value} onChange={() => setSet(value)} />
                  <span>
                    {t.practice.sets[value].title}
                    <small>{t.practice.sets[value].help(count)}</small>
                  </span>
                </label>
              )
            })}
          </div>
        </fieldset>
      </div>

      <div className="field">
        <fieldset className="field-set">
          <legend>{t.practice.whichExercise}</legend>
          <div className="option-grid">
            {available.map((value) => (
              <label key={value} className="choice choice-wide">
                <input type="radio" name="practice-mode" checked={mode === value} onChange={() => setMode(value)} />
                <span>
                  {t.practice.modes[value].title}
                  <small>{t.practice.modes[value].help}</small>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      {/* In the page flow, not in the sticky footer: only the button follows the scroll. */}
      {!enough && (
        <p className="field-help">
          {pool.length === 0 ? t.practice.noWords : t.practice.needAtLeast(MIN_WORDS[mode])}
        </p>
      )}

      <div className="practice-footer">
        <button type="button" className="key key-primary" disabled={!enough} onClick={start}>
          {t.practice.start}
        </button>
      </div>
    </section>
  )
}

/** Practice flashcard: self-check without FSRS rating. */
function PracticeCard({ entry, studyState, onAnswer }: { entry: VocabEntry; studyState: StudyState; onAnswer: (known: boolean) => void }) {
  const { t } = useI18n()
  const [revealed, setRevealed] = useState(false)
  return (
    <>
      <FlashCard
        entry={entry}
        showTransliteration={studyState.settings.showTransliteration}
        revealed={revealed}
        onReveal={() => setRevealed(true)}
      />
      <div className="session-actions">
        {revealed ? (
          <div className="ratings ratings-two">
            <button type="button" className="key key-secondary rating-again" onClick={() => onAnswer(false)}>
              {t.practice.again}
            </button>
            <button type="button" className="key key-primary" onClick={() => onAnswer(true)}>
              {t.practice.knew}
            </button>
          </div>
        ) : (
          <button type="button" className="key key-primary" onClick={() => setRevealed(true)}>
            {t.common.showAnswer}
          </button>
        )}
      </div>
    </>
  )
}
