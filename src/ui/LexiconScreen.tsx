import { useDeferredValue, useEffect, useRef, useState, type MouseEvent } from 'react'
import { matchesQuery, wordStatus, type WordStatus } from '../domain/lexicon'
import type { StudyState } from '../domain/queue'
import type { VocabEntry } from '../domain/vocab'
import { FlashCard } from './FlashCard'
import { useI18n } from './i18n'
import { useNow } from './useNow'

type Filter = 'all' | WordStatus

export function LexiconScreen({ studyState }: { studyState: StudyState }) {
  const { t, language, format } = useI18n()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [openId, setOpenId] = useState<string | null>(null)
  // Typing stays responsive: the list filters with the deferred value.
  const deferredQuery = useDeferredValue(query)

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
          placeholder={t.lexicon.searchPlaceholder}
          aria-label={t.lexicon.searchLabel}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="filters" role="group" aria-label={t.lexicon.filterLabel}>
          {(['all', 'new', 'learning', 'acquired'] as const).map((value) => (
            <button
              key={value}
              type="button"
              className="filter"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {value === 'all' ? t.lexicon.all : t.lexicon.status[value]} <span>{format.integer(counts[value])}</span>
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="lexicon-empty">{t.lexicon.empty}</p>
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
                  <span className={`status-dot status-${status}`} title={t.lexicon.status[status]}>
                    <span className="visually-hidden">{t.lexicon.status[status]}</span>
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
  const { t, format } = useI18n()
  const dialog = useRef<HTMLDialogElement>(null)
  const now = useNow()
  const card = studyState.cards[entry.id]
  const status: WordStatus = wordStatus(card)

  // A native modal dialog: focus trap, Escape to close and backdrop come for free.
  // Focus goes to the dialog itself rather than its first button, which would show a ring.
  useEffect(() => {
    dialog.current?.showModal()
    dialog.current?.focus()
  }, [])

  // A tap on the dimmed backdrop reaches the dialog itself, outside its own box.
  const closeOnBackdrop = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target !== event.currentTarget) return
    const box = event.currentTarget.getBoundingClientRect()
    const inside =
      event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom
    if (!inside) event.currentTarget.close()
  }

  return (
    <dialog
      ref={dialog}
      className="sheet"
      tabIndex={-1}
      onClose={onClose}
      onClick={closeOnBackdrop}
      aria-label={t.lexicon.sheetLabel(entry.lemma)}
    >
      <div className="sheet-header">
        <span className={`status-pill status-${status}`}>{t.lexicon.status[status]}</span>
        <button type="button" className="icon-button" onClick={() => dialog.current?.close()} aria-label={t.common.close}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
      <FlashCard entry={entry} showTransliteration revealed onReveal={() => {}} />
      <p className="sheet-footer">
        {t.lexicon.rank(entry.rank, studyState.entries.length)}
        {card && t.lexicon.nextReview(card.dueAt <= now ? null : format.delay(now, card.dueAt))}
      </p>
    </dialog>
  )
}
