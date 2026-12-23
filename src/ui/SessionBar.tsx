import { useI18n } from './i18n'

interface SessionBarProps {
  onExit: () => void
  /** Share of the session done, 0–1; omitted for games without steps. */
  progress?: number
  remaining?: number
}

export function SessionBar({ onExit, progress, remaining }: SessionBarProps) {
  const { t, format } = useI18n()
  return (
    <header className="session-bar">
      <button type="button" className="icon-button" onClick={onExit} aria-label={t.common.quitSession}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
      {progress !== undefined ? (
        <div
          className="session-progress"
          role="progressbar"
          aria-label={t.common.sessionProgress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
        >
          <span style={{ width: `${progress * 100}%` }} />
        </div>
      ) : (
        <span />
      )}
      {remaining !== undefined && (
        <span className="session-remaining" aria-label={t.common.remainingSteps(remaining)}>
          {format.integer(remaining)}
        </span>
      )}
    </header>
  )
}
