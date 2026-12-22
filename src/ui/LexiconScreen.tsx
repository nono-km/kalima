import { useDeferredValue, useEffect, useRef, useState } from 'react'
import { matchesQuery, wordStatus, type WordStatus } from '../domain/lexicon'
import type { StudyState } from '../domain/queue'
import type { VocabEntry } from '../domain/vocab'
import { FlashCard } from './FlashCard'
import { formatDelay, formatInteger } from './format'
import { useNow } from './useNow'

const STATUS_LABELS: Record<WordStatus, string> = {
  new: 'À découvrir',
  learning: 'En cours',
  acquired: 'Acquis',
}

type Filter = 'all' | WordStatus

export function LexiconScreen({ studyState }: { studyState: StudyState }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [openId, setOpenId] = useState<string | null>(null)
  // Typing stays responsive: the list filters with the deferred value.
  const deferredQuery = useDeferredValue(query)
  const language = studyState.settings.translationLanguage

  const statusOf = (entry: VocabEntry) => wordStatus(studyState.cards[entry.id])
  const counts = { all: studyState.entries.length, new: 0, learning: 0, acquired: 0 }
  for (const entry of studyState.entries) counts[statusOf(entry)] += 1

  const visible = studyState.entries.filter(
    (entry) => (filter === 'all' || statusOf(entry) === filter) && matchesQuery(entry, deferredQuery, language),
  )
  const opened = openId ? studyState.entries.find((entry) => entry.id === openId) : undefined

  return (
    <section className="lexicon">
      <div className="lexicon-controls">
        <input
          type="search"
          className="search"
          placeholder="Arabe, français ou phonétique"
          aria-label="Rechercher un mot"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="filters" role="group" aria-label="Filtrer par statut">
          {(['all', 'new', 'learning', 'acquired'] as const).map((value) => (
            <button
              key={value}
              type="button"
              className="filter"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {value === 'all' ? 'Tous' : STATUS_LABELS[value]} <span>{formatInteger(counts[value])}</span>
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="lexicon-empty">Aucun mot ne correspond à cette recherche.</p>
      ) : (
        <ul className="word-list">
          {visible.map((entry) => {
            const status = statusOf(entry)
            return (
              <li key={entry.id}>
                <button type="button" className="word-row" onClick={() => setOpenId(entry.id)}>
                  <span className="word-rank">{entry.rank}</span>
                  <span className="word-meaning">
                    {entry.translations[language].flashcard}
                    <small>{entry.transliteration}</small>
                  </span>
                  <span className="word-arabic" lang="ar" dir="rtl">
                    {entry.lemma}
                  </span>
                  <span className={`status-dot status-${status}`} title={STATUS_LABELS[status]}>
                    <span className="visually-hidden">{STATUS_LABELS[status]}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {opened && <WordSheet entry={opened} studyState={studyState} onClose={() => setOpenId(null)} />}
    </section>
  )
}

function WordSheet({ entry, studyState, onClose }: { entry: VocabEntry; studyState: StudyState; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const now = useNow()
  const card = studyState.cards[entry.id]
  const status = wordStatus(card)

  // A native modal dialog: focus trap, Escape to close and backdrop come for free.
  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  return (
    <dialog ref={dialog} className="sheet" onClose={onClose} aria-label={`Fiche du mot ${entry.lemma}`}>
      <div className="sheet-header">
        <span className={`status-pill status-${status}`}>{STATUS_LABELS[status]}</span>
        <button type="button" className="icon-button" onClick={() => dialog.current?.close()} aria-label="Fermer">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
      <FlashCard
        entry={entry}
        language={studyState.settings.translationLanguage}
        showTransliteration
        revealed
        onReveal={() => {}}
      />
      <p className="sheet-footer">
        Rang {entry.rank} sur {studyState.entries.length}.
        {card && ` Prochaine révision ${card.dueAt <= now ? 'aujourd’hui' : `dans ${formatDelay(now, card.dueAt)}`}.`}
      </p>
    </dialog>
  )
}
