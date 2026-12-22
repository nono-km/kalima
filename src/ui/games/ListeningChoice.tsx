import { useEffect, useState } from 'react'
import { buildChoices } from '../../domain/choices'
import type { TranslationLanguage, VocabEntry } from '../../domain/vocab'
import { speakArabic } from '../speech'

interface ListeningChoiceProps {
  entry: VocabEntry
  /** Entries to draw the three distractors from. */
  pool: VocabEntry[]
  language: TranslationLanguage
  onDone: (correct: boolean) => void
}

/** Hear a word, then pick its written Arabic form among four. */
export function ListeningChoice({ entry, pool, language, onDone }: ListeningChoiceProps) {
  // Built once, so the options never move while answering.
  const [choices] = useState(() => buildChoices(entry, pool, language))
  const [chosenId, setChosenId] = useState<string | null>(null)
  const answered = chosenId !== null
  const correct = chosenId === entry.id

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const index = Number(event.key) - 1
      if (event.key === 'l' || event.key === 'L') speakArabic(entry.lemma)
      else if (!answered && index >= 0 && index < choices.length) setChosenId(choices[index].id)
      else if (answered && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault()
        onDone(correct)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [answered, choices, correct, entry.lemma, onDone])

  return (
    <div className="game">
      <div className="card game-card">
        <button type="button" className="listen-big" onClick={() => speakArabic(entry.lemma)} aria-keyshortcuts="L">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
          </svg>
          <span>Écouter le mot</span>
        </button>
        <p className="game-prompt" role="status">
          {!answered
            ? 'Quel mot avez-vous entendu ?'
            : `${correct ? 'Bonne réponse' : 'Ce n’était pas ça'} : ${entry.transliteration}, « ${entry.translations[language].flashcard} ».`}
        </p>
      </div>

      <div className="choice-list choice-list-arabic" role="group" aria-label="Choisissez le mot entendu">
        {choices.map((choice, index) => {
          const state = !answered ? '' : choice.id === entry.id ? 'is-right' : choice.id === chosenId ? 'is-wrong' : 'is-dim'
          return (
            <button
              key={choice.id}
              type="button"
              className={`option option-arabic ${state}`}
              lang="ar"
              dir="rtl"
              disabled={answered}
              onClick={() => setChosenId(choice.id)}
              aria-keyshortcuts={String(index + 1)}
            >
              {choice.lemma}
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
