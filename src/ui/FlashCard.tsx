import type { TranslationLanguage, VocabEntry } from '../domain/vocab'
import { categoryLabel, formatInteger, natureLabel } from './format'
import { homographIds } from './vocabulary'

interface FlashCardProps {
  entry: VocabEntry
  language: TranslationLanguage
  revealed: boolean
  onReveal: () => void
}

export function FlashCard({ entry, language, revealed, onReveal }: FlashCardProps) {
  const translation = entry.translations[language]
  const showFullSenses = translation.full !== translation.flashcard

  return (
    <article className="card" aria-live="polite">
      <button
        type="button"
        className="card-front"
        onClick={onReveal}
        disabled={revealed}
        // Tapping the card is a shortcut; keyboard and screen-reader users get the explicit button below.
        tabIndex={-1}
      >
        <span className="card-lemma" lang="ar" dir="rtl">
          {entry.lemma}
        </span>
        {homographIds.has(entry.id) && <span className="card-hint">{categoryLabel(entry.category)}</span>}
      </button>

      {revealed && (
        <div className="card-back">
          <p className="card-answer">{translation.flashcard}</p>
          {showFullSenses && <p className="card-senses">{translation.full}</p>}

          <dl className="card-details">
            {entry.root && (
              <div>
                <dt>Racine</dt>
                <dd lang="ar" dir="rtl" className="card-root">
                  {entry.root}
                </dd>
              </div>
            )}
            <div>
              <dt>Nature</dt>
              <dd>{natureLabel(entry.category, entry.verbForm)}</dd>
            </div>
            <div>
              <dt>Fréquence</dt>
              <dd>{formatInteger(entry.occurrences)} occurrences</dd>
            </div>
          </dl>

          {(entry.noteFr || entry.needsExpertCheck) && (
            <details className="card-note">
              <summary>Note</summary>
              {entry.noteFr && <p>{entry.noteFr}</p>}
              {entry.needsExpertCheck && (
                <p className="card-caution">Le sens de ce mot est signalé comme à vérifier par un spécialiste.</p>
              )}
            </details>
          )}
        </div>
      )}
    </article>
  )
}
