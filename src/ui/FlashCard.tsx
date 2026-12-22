import type { TranslationLanguage, VocabEntry } from '../domain/vocab'
import { categoryLabel, formatInteger, natureLabel } from './format'
import { ListenButton } from './ListenButton'
import { homographIds } from './vocabulary'

interface FlashCardProps {
  entry: VocabEntry
  language: TranslationLanguage
  showTransliteration: boolean
  revealed: boolean
  /** Small label above the word, e.g. "Nouveau mot". */
  badge?: string
  onReveal: () => void
}

export function FlashCard({ entry, language, showTransliteration, revealed, onReveal, badge }: FlashCardProps) {
  const translation = entry.translations[language]
  const showFullSenses = translation.full !== translation.flashcard

  return (
    // Tapping anywhere on the card reveals it (touch shortcut); keyboard and screen-reader
    // users have the explicit "Afficher la réponse" button and the Space key.
    <article className={revealed ? 'card' : 'card card-hidden'} aria-live="polite" onClick={revealed ? undefined : onReveal}>
      <div className="card-front">
        {badge && <span className="card-badge">{badge}</span>}
        <span className="card-lemma" lang="ar" dir="rtl">
          {entry.lemma}
        </span>
        {homographIds.has(entry.id) && <span className="card-hint">{categoryLabel(entry.category)}</span>}
        {revealed && showTransliteration && (
          <span className="card-transliteration" lang="ar-Latn">
            {entry.transliteration}
          </span>
        )}
        <ListenButton text={entry.lemma} />
        {!revealed && <span className="card-tap">Touchez la carte pour voir le sens</span>}
      </div>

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
