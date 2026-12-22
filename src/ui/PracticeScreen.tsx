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
import { formatInteger } from './format'
import { ListeningChoice } from './games/ListeningChoice'
import { MatchingGame } from './games/MatchingGame'
import { MultipleChoice } from './games/MultipleChoice'
import { SessionBar } from './LearnScreen'
import { isSpeechSupported } from './speech'
import { useNow } from './useNow'

const SET_LABELS: Record<PracticeSet, { title: string; help: (count: number) => string }> = {
  learning: { title: 'Mots en cours', help: (n) => `${n} pas encore acquis` },
  difficult: { title: 'Mots difficiles', help: (n) => `${n} oublié${n > 1 ? 's' : ''} ou jugé${n > 1 ? 's' : ''} difficile${n > 1 ? 's' : ''}` },
  today: { title: 'Mots du jour', help: (n) => `${n} découvert${n > 1 ? 's' : ''} aujourd’hui` },
  studied: { title: 'Tous les mots étudiés', help: (n) => `${n} au total` },
}

const MODE_LABELS: Record<PracticeMode, { title: string; help: string }> = {
  flashcards: { title: 'Cartes', help: 'Retrouver le sens, puis vérifier' },
  choice: { title: 'QCM', help: 'Choisir le sens parmi quatre' },
  listening: { title: 'Écoute', help: 'Reconnaître le mot entendu' },
  matching: { title: 'Association', help: 'Relier mots et sens' },
}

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
            {round.mode === 'matching' ? formatInteger(round.queue.length) : `${round.correct}/${round.answered}`}
          </p>
          <p className="today-summary">
            {round.mode === 'matching' ? 'mots associés.' : 'bonnes réponses.'} L’entraînement ne modifie pas votre
            planning de révision.
          </p>
          <div className="today-actions">
            <button type="button" className="key key-primary" onClick={start}>
              Recommencer
            </button>
            <button type="button" className="key key-secondary" onClick={exit}>
              Changer d’exercice
            </button>
          </div>
        </section>
      )
    }

    const entry = round.queue[round.index]
    const language = studyState.settings.translationLanguage
    const step = `${round.index}:${entry.id}`
    return (
      <section className="session">
        <SessionBar
          onExit={exit}
          progress={round.mode === 'matching' ? undefined : round.index / round.queue.length}
          remaining={round.mode === 'matching' ? undefined : round.queue.length - round.index}
        />
        {round.mode === 'matching' && (
          <MatchingGame entries={round.queue} language={language} onFinish={() => answer(true)} />
        )}
        {round.mode === 'choice' && (
          <MultipleChoice
            key={step}
            entry={entry}
            pool={studyState.entries}
            language={language}
            showTransliteration={studyState.settings.showTransliteration}
            onDone={(correct) => answer(correct)}
          />
        )}
        {round.mode === 'listening' && (
          <ListeningChoice
            key={step}
            entry={entry}
            pool={studyState.entries}
            language={language}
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
        Révisez librement, autant que vous voulez. L’entraînement ne modifie pas le planning de vos révisions.
      </p>

      <fieldset className="field">
        <legend>Quels mots ?</legend>
        <div className="option-grid">
          {PRACTICE_SETS.map((value) => {
            const count = practiceEntries(studyState, value, now).length
            return (
              <label key={value} className="choice choice-wide">
                <input type="radio" name="practice-set" checked={set === value} onChange={() => setSet(value)} />
                <span>
                  {SET_LABELS[value].title}
                  <small>{SET_LABELS[value].help(count)}</small>
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>

      <fieldset className="field">
        <legend>Quel exercice ?</legend>
        <div className="option-grid">
          {available.map((value) => (
            <label key={value} className="choice choice-wide">
              <input type="radio" name="practice-mode" checked={mode === value} onChange={() => setMode(value)} />
              <span>
                {MODE_LABELS[value].title}
                <small>{MODE_LABELS[value].help}</small>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {!enough && (
        <p className="field-help">
          {pool.length === 0
            ? 'Aucun mot dans cette sélection pour l’instant : apprenez quelques mots dans l’onglet Apprendre.'
            : `Il faut au moins ${MIN_WORDS[mode]} mots pour cet exercice.`}
        </p>
      )}
      <button type="button" className="key key-primary" disabled={!enough} onClick={start}>
        Commencer
      </button>
    </section>
  )
}

/** Practice flashcard: self-check without FSRS rating. */
function PracticeCard({ entry, studyState, onAnswer }: { entry: VocabEntry; studyState: StudyState; onAnswer: (known: boolean) => void }) {
  const [revealed, setRevealed] = useState(false)
  return (
    <>
      <FlashCard
        entry={entry}
        language={studyState.settings.translationLanguage}
        showTransliteration={studyState.settings.showTransliteration}
        revealed={revealed}
        onReveal={() => setRevealed(true)}
      />
      <div className="session-actions">
        {revealed ? (
          <div className="ratings ratings-two">
            <button type="button" className="key key-secondary rating-again" onClick={() => onAnswer(false)}>
              À revoir
            </button>
            <button type="button" className="key key-primary" onClick={() => onAnswer(true)}>
              Je savais
            </button>
          </div>
        ) : (
          <button type="button" className="key key-primary" onClick={() => setRevealed(true)}>
            Afficher la réponse
          </button>
        )}
      </div>
    </>
  )
}
