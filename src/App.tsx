import { useState } from 'react'
import { createLocalStorageRepository } from './storage/localStorageRepository'
import { ProgressScreen } from './ui/ProgressScreen'
import { ReviewScreen } from './ui/ReviewScreen'
import { SettingsScreen } from './ui/SettingsScreen'
import { useAppData } from './ui/useAppData'

const repository = createLocalStorageRepository()

// Simple stroke icons (24×24), drawn with currentColor.
const TABS = [
  { id: 'review', label: 'Réviser', icon: 'M4 7h12v13H4zM8 4h12v13' },
  { id: 'progress', label: 'Progrès', icon: 'M5 20V12M12 20V5M19 20v-8' },
  { id: 'settings', label: 'Réglages', icon: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4' },
] as const

type TabId = (typeof TABS)[number]['id']

function App() {
  const [tab, setTab] = useState<TabId>('review')
  const [inSession, setInSession] = useState(false)
  const { data, studyState, lastAnswerAt, answer, updateSettings, replaceData } = useAppData(repository)
  const fullScreen = tab === 'review' && inSession

  return (
    <div className={fullScreen ? 'app app-fullscreen' : 'app'}>
      <main className="screen">
        {tab === 'review' && (
          <ReviewScreen
            studyState={studyState}
            lastAnswerAt={lastAnswerAt}
            inSession={inSession}
            onSessionChange={setInSession}
            onAnswer={answer}
          />
        )}
        {tab === 'progress' && <ProgressScreen studyState={studyState} />}
        {tab === 'settings' && <SettingsScreen data={data} onChange={updateSettings} onReplaceData={replaceData} />}
      </main>

      {!fullScreen && (
        <nav className="tabs" aria-label="Navigation principale">
          {TABS.map(({ id, label, icon }) => (
            <button
              key={id}
              type="button"
              className="tab"
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => setTab(id)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={icon} />
              </svg>
              {label}
            </button>
          ))}
        </nav>
      )}
    </div>
  )
}

export default App
