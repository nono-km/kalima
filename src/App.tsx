import { useState } from 'react'
import { createLocalStorageRepository } from './storage/localStorageRepository'
import { ProgressScreen } from './ui/ProgressScreen'
import { ReviewScreen } from './ui/ReviewScreen'
import { SettingsScreen } from './ui/SettingsScreen'
import { useAppData } from './ui/useAppData'

const repository = createLocalStorageRepository()

const TABS = [
  { id: 'review', label: 'Réviser' },
  { id: 'progress', label: 'Progrès' },
  { id: 'settings', label: 'Réglages' },
] as const

type TabId = (typeof TABS)[number]['id']

function App() {
  const [tab, setTab] = useState<TabId>('review')
  const { data, studyState, lastAnswerAt, answer, updateSettings, replaceData } = useAppData(repository)

  return (
    <div className="app">
      <main className="screen">
        {tab === 'review' && <ReviewScreen studyState={studyState} lastAnswerAt={lastAnswerAt} onAnswer={answer} />}
        {tab === 'progress' && <ProgressScreen studyState={studyState} />}
        {tab === 'settings' && <SettingsScreen data={data} onChange={updateSettings} onReplaceData={replaceData} />}
      </main>

      <nav className="tabs" aria-label="Navigation principale">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className="tab"
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>
    </div>
  )
}

export default App
