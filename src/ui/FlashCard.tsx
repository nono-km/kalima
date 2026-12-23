import type { VocabEntry } from '../domain/vocab'
import { useI18n } from './i18n'
import { ListenButton } from './ListenButton'
import { homographIds } from './vocabulary'

interface FlashCardProps {
  entry: VocabEntry
  showTransliteration: boolean
  revealed: boolean
  /** Small label above the word, e.g. "Nouveau mot". */
  badge?: string
  onReveal: () => void
}

/** Front: Arabic word and Listen button. Back (once revealed): everything else. */
export function FlashCard({ entry, showTransliteration, revealed, onReveal, badge }: FlashCardProps) {
  const { t, language } = useI18n()
  const translation = entry.translations[language]
  const showFullSenses = translation.full !== translation.flashcard
  const category = t.card.categories[entry.category]

  return (
    // Tapping anywhere on the card reveals it (touch shortcut); keyboard and screen-reader
    // users have the explicit "Show answer" button and the Space key.
    <article className={revealed ? 'card' : 'card card-hidden'} aria-live="polite" onClick={revealed ? undefined : onReveal}>
      <div className="card-front">
        {badge && <span className="card-badge">{badge}</span>}
        <span className="card-lemma" lang="ar" dir="rtl">
          {entry.lemma}
        </span>
        {homographIds.has(entry.id) && <span className="card-hint">{category}</span>}
        {revealed && showTransliteration && (
          <span className="card-transliteration" lang="ar-Latn">
            {entry.transliteration}
          </span>
        )}
        <ListenButton text={entry.lemma} />
        {!revealed && <span className="card-tap">{t.card.tapToReveal}</span>}
      </div>

      {revealed && (
        <div className="card-back">
          <p className="card-answer">{translation.flashcard}</p>
          {showFullSenses && <p className="card-senses">{translation.full}</p>}

          <dl className="card-details">
            {entry.root && (
              <div>
                <dt>{t.card.root}</dt>
                <dd lang="ar" dir="rtl" className="card-root">
                  {entry.root}
                </dd>
              </div>
            )}
            <div>
              <dt>{t.card.nature}</dt>
              <dd>{entry.verbForm ? `${category}, ${t.card.verbForm(entry.verbForm)}` : category}</dd>
            </div>
            <div>
              <dt>{t.card.frequency}</dt>
              <dd>{t.card.occurrences(entry.occurrences)}</dd>
            </div>
          </dl>

          {(entry.noteFr || entry.needsExpertCheck) && (
            <details className="card-note">
              <summary>{t.card.note}</summary>
              {entry.noteFr && <p lang="fr">{entry.noteFr}</p>}
              {entry.needsExpertCheck && <p className="card-caution">{t.card.expertCheck}</p>}
            </details>
          )}
        </div>
      )}
    </article>
  )
}
