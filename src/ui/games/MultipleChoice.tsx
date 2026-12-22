import { useEffect, useState } from 'react'
import { buildChoices } from '../../domain/choices'
import type { TranslationLanguage, VocabEntry } from '../../domain/vocab'
import { ListenButton } from '../ListenButton'

interface MultipleChoiceProps {
  entry: VocabEntry
  /** Entries to draw the three distractors from. */
  pool: VocabEntry[]
  language: TranslationLanguage
  showTransliteration: boolean
  /** Called when the user moves on, with whether the first choice was right. */
  onDone: (correct: boolean) => void
}

/** Arabic word → pick its meaning among four. Feedback is shown before moving on. */
export function MultipleChoice({ entry, pool, language, showTransliteration, onDone }: MultipleChoiceProps) {
  // Built once, so the options never move while answering.
  const [choices] = useState(() => buildChoices(entry, pool, language))
  const [chosenId, setChosenId] = useState<string | null>(null)
  const answered = chosenId !== null
  const correct = chosenId === entry.id

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const index = Number(event.key) - 1
      if (!answered && index >= 0 && index < choices.length) setChosenId(choices[index].id)
      else if (answered && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault()
        onDone(correct)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [answered, choices, correct, onDone])

  return (
    <div className="game">
      <div className="card game-card">
        <div className="card-front">
          <span className="card-lemma" lang="ar" dir="rtl">
            {entry.lemma}
          </span>
          {answered && showTransliteration && (
            <span className="card-transliteration" lang="ar-Latn">
              {entry.transliteration}
            </span>
          )}
          <ListenButton text={entry.lemma} />
        </div>
        <p className="game-prompt" role="status">
          {!answered ? 'Quel est le sens de ce mot ?' : correct ? 'Bonne réponse.' : 'Ce n’est pas ça : la bonne réponse est en surbrillance.'}
        </p>
      </div>

      <div className="choice-list" role="group" aria-label="Choisissez le sens">
        {choices.map((choice, index) => {
          const state = !answered ? '' : choice.id === entry.id ? 'is-right' : choice.id === chosenId ? 'is-wrong' : 'is-dim'
          return (
            <button
              key={choice.id}
              type="button"
              className={`option ${state}`}
              disabled={answered}
              onClick={() => setChosenId(choice.id)}
              aria-keyshortcuts={String(index + 1)}
            >
              {choice.translations[language].flashcard}
            </button>
          )
        })}
      </div>

      <div className="session-actions">
        {answered && (
          <button type="button" className="key key-primary" onClick={() => onDone(correct)}>
            Continuer
          </button>
        )}
      </div>
    </div>
  )
}
