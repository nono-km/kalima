import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { createLocalStorageRepository } from './storage/localStorageRepository'
import type { AppData } from './storage/appData'
import { AccountPanel } from './ui/AccountPanel'
import { createI18n, I18nContext, type Messages } from './ui/i18n'
import { LearnScreen, type LearnMode } from './ui/LearnScreen'
import { LexiconScreen } from './ui/LexiconScreen'
import { PracticeScreen } from './ui/PracticeScreen'
import { ProgressScreen } from './ui/ProgressScreen'
import { SettingsScreen } from './ui/SettingsScreen'
import { useAppData } from './ui/useAppData'
import { useCloudSync } from './ui/useCloudSync'
import { useUpdateAvailable } from './ui/update'

const repository = createLocalStorageRepository()

// Simple stroke icons (24×24), drawn with currentColor.
const TABS = [
  { id: 'learn', icon: 'M4 7h12v13H4zM8 4h12v13' },
  { id: 'practice', icon: 'M13 3L5 14h6l-1 7 8-11h-6z' },
  { id: 'lexicon', icon: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11' },
  { id: 'progress', icon: 'M5 20V12M12 20V5M19 20v-8' },
  { id: 'settings', icon: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4' },
] as const satisfies readonly { id: keyof Messages['tabs']; icon: string }[]

type TabId = (typeof TABS)[number]['id']

function App() {
  const [tab, setTab] = useState<TabId>('learn')
  const [learnMode, setLearnMode] = useState<LearnMode>('home')
  const [inPractice, setInPractice] = useState(false)
  const { data, studyState, saveFailed, lastAnswerAt, answer, learnMore, updateSettings, replaceData } = useAppData(repository)
  const cloud = useCloudSync(data, replaceData)
  const updateAvailable = useUpdateAvailable()
  const language = data.settings.translationLanguage
  const i18n = useMemo(() => createI18n(language), [language])
  // Lets screen readers and the browser (hyphenation, fonts) know the page language.
  useEffect(() => {
    document.documentElement.lang = language
  }, [language])
  // The "modern" style lives in theme-modern.css, scoped to this class. Applied
  // before paint, so the page never flashes the other style.
  const modern = data.settings.style !== 'minimal'
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('modern', modern)
  }, [modern])

  /** Import and reset replace the progress everywhere, including the cloud copy. */
  function replaceEverywhere(next: AppData) {
    cloud.replaceCloudOnNextSync()
    replaceData(next)
  }

  function selectTab(id: TabId) {
    setTab(id)
    // Coming back to a tab always shows its home view.
    setLearnMode('home')
    setInPractice(false)
  }

  return (
    <I18nContext value={i18n}>
      {/* While a session is shown, CSS hides the tab bar (.app:has(.session)). */}
      <div className="app">
        {/* One scroll area per tab (key): a tab always opens at its top. */}
        <main className="screen" key={tab}>
          {tab === 'learn' && (
            <LearnScreen
              studyState={studyState}
              lastAnswerAt={lastAnswerAt}
              mode={learnMode}
              onModeChange={setLearnMode}
              onAnswer={answer}
              onLearnMore={learnMore}
              onRaiseGoal={(goal) => updateSettings({ goal })}
            />
          )}
          {tab === 'practice' && <PracticeScreen studyState={studyState} inRound={inPractice} onRoundChange={setInPractice} />}
          {tab === 'lexicon' && <LexiconScreen studyState={studyState} />}
          {tab === 'progress' && <ProgressScreen studyState={studyState} />}
          {tab === 'settings' && <SettingsScreen
              data={data}
              onChange={updateSettings}
              onReplaceData={replaceEverywhere}
              account={<AccountPanel email={cloud.email} status={cloud.status} lastSyncedAt={cloud.lastSyncedAt} />}
            />}
        </main>

        {/* Not during a session (CSS): a reload there would lose the session in progress. */}
        {updateAvailable && !saveFailed && (
          <div className="notice" role="status">
            <p>{i18n.t.notices.updateAvailable}</p>
            <button type="button" onClick={() => location.reload()}>
              {i18n.t.notices.reload}
            </button>
          </div>
        )}
        {saveFailed && (
          <div className="notice notice-danger" role="alert">
            <p>{i18n.t.notices.saveFailed}</p>
            {tab !== 'settings' && (
              <button type="button" onClick={() => selectTab('settings')}>
                {i18n.t.notices.openSettings}
              </button>
            )}
          </div>
        )}

        <nav className="tabs" aria-label={i18n.t.tabs.navigation}>
          {TABS.map(({ id, icon }) => (
            <button
              key={id}
              type="button"
              className="tab"
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => selectTab(id)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={icon} />
              </svg>
              {i18n.t.tabs[id]}
            </button>
          ))}
        </nav>
      </div>
    </I18nContext>
  )
}

export default App
