import { useState } from 'react'
import { shuffle } from '../../domain/choices'
import type { TranslationLanguage, VocabEntry } from '../../domain/vocab'

interface MatchingGameProps {
  entries: VocabEntry[]
  language: TranslationLanguage
  onFinish: (mistakes: number) => void
}

type Side = 'arabic' | 'meaning'

/** Tap an Arabic word, then its meaning (or the reverse). No effect on the FSRS schedule. */
export function MatchingGame({ entries, language, onFinish }: MatchingGameProps) {
  // Each column is shuffled once, when the game starts.
  const [arabicOrder] = useState(() => shuffle(entries))
  const [meaningOrder] = useState(() => shuffle(entries))
  const [selected, setSelected] = useState<{ side: Side; id: string } | null>(null)
  const [matched, setMatched] = useState<Set<string>>(new Set())
  const [wrong, setWrong] = useState<{ arabic: string; meaning: string } | null>(null)
  const [mistakes, setMistakes] = useState(0)
  const done = matched.size === entries.length

  function pick(side: Side, id: string) {
    if (matched.has(id)) return
    setWrong(null)
    if (!selected || selected.side === side) {
      setSelected({ side, id })
      return
    }
    if (selected.id === id) {
      setMatched(new Set(matched).add(id))
    } else {
      setMistakes((count) => count + 1)
      setWrong(side === 'arabic' ? { arabic: id, meaning: selected.id } : { arabic: selected.id, meaning: id })
    }
    setSelected(null)
  }

  function tileClass(side: Side, id: string): string {
    if (matched.has(id)) return 'tile is-matched'
    if (selected?.side === side && selected.id === id) return 'tile is-selected'
    if (wrong && wrong[side] === id) return 'tile is-wrong'
    return 'tile'
  }

  return (
    <div className="game">
      <p className="game-prompt">
        {done ? `Terminé, ${mistakes === 0 ? 'sans erreur' : `${mistakes} erreur${mistakes > 1 ? 's' : ''}`}.` : 'Associez chaque mot à son sens.'}
      </p>
      <div className="matching">
        <div className="matching-column">
          {meaningOrder.map((entry) => (
            <button
              key={entry.id}
              type="button"
              className={tileClass('meaning', entry.id)}
              disabled={matched.has(entry.id)}
              aria-pressed={selected?.side === 'meaning' && selected.id === entry.id}
              onClick={() => pick('meaning', entry.id)}
            >
              {entry.translations[language].flashcard}
            </button>
          ))}
        </div>
        <div className="matching-column">
          {arabicOrder.map((entry) => (
            <button
              key={entry.id}
              type="button"
              className={`${tileClass('arabic', entry.id)} tile-arabic`}
              lang="ar"
              dir="rtl"
              disabled={matched.has(entry.id)}
              aria-pressed={selected?.side === 'arabic' && selected.id === entry.id}
              onClick={() => pick('arabic', entry.id)}
            >
              {entry.lemma}
            </button>
          ))}
        </div>
      </div>
      <div className="session-actions">
        {done && (
          <button type="button" className="key key-primary" onClick={() => onFinish(mistakes)}>
            Terminer
          </button>
        )}
      </div>
    </div>
  )
}
