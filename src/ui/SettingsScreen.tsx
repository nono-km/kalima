import { useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { APP_STYLES, GOAL_PRESETS, NEW_CARDS_PER_DAY_PRESETS, type Settings } from '../domain/settings'
import type { TranslationLanguage } from '../domain/vocab'
import { emptyAppData, fromStored, toStored, type AppData } from '../storage/appData'
import { useI18n } from './i18n'
import { dataset } from './vocabulary'

interface SettingsScreenProps {
  data: AppData
  onChange: (changes: Partial<Settings>) => void
  onReplaceData: (data: AppData) => void
  /** Account and sync panel, shown first. */
  account: ReactNode
}

const LANGUAGES: { value: TranslationLanguage; label: string }[] = [
  // Each language is named in itself, so it can be found whatever the current language.
  { value: 'fr', label: 'Français' },
  { value: 'en', label: 'English' },
]

export function SettingsScreen({ data, onChange, onReplaceData, account }: SettingsScreenProps) {
  const { t } = useI18n()
  const { settings } = data
  const total = dataset.entries.length
  const goalOptions = [...GOAL_PRESETS.filter((goal) => goal < total), total]
  const [message, setMessage] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const coverageOf = (goal: number) =>
    dataset.entries.filter((entry) => entry.rank <= goal).reduce((sum, entry) => sum + entry.coverageSharePct, 0)

  function exportBackup() {
    const blob = new Blob([JSON.stringify(toStored(data), null, 2)], { type: 'application/json' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `${t.settings.backupFileName}-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    // Revoking immediately can cancel the download in Safari.
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    setMessage(t.settings.exported)
  }

  async function importBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const imported = fromStored(JSON.parse(await file.text()))
      if (!window.confirm(t.settings.confirmImport)) return
      onReplaceData(imported)
      setMessage(t.settings.imported(Object.keys(imported.cards).length))
    } catch {
      // Invalid JSON or invalid backup shape: the details only matter to developers.
      setMessage(t.settings.importFailed)
    }
  }

  function resetProgress() {
    if (!window.confirm(t.settings.confirmReset)) return
    onReplaceData({ ...emptyAppData(), settings })
    setMessage(t.settings.resetDone)
  }

  return (
    <section className="settings">
      {account}
      <div className="field">
        <fieldset className="field-set">
          <legend>{t.settings.goal}</legend>
          <p className="field-help">{t.settings.goalHelp}</p>
          <div className="choices">
            {goalOptions.map((goal) => (
              <label key={goal} className="choice">
                <input type="radio" name="goal" checked={settings.goal === goal} onChange={() => onChange({ goal })} />
                <span>
                  {t.settings.words(goal)}
                  <small>{t.settings.ofText(coverageOf(goal))}</small>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="field">
        <fieldset className="field-set">
          <legend>{t.settings.newPerDay}</legend>
          <div className="choices choices-row">
            {NEW_CARDS_PER_DAY_PRESETS.map((count) => (
              <label key={count} className="choice">
                <input
                  type="radio"
                  name="newCardsPerDay"
                  checked={settings.newCardsPerDay === count}
                  onChange={() => onChange({ newCardsPerDay: count })}
                />
                <span>{count}</span>
              </label>
            ))}
          </div>
          <p className="field-help">{t.settings.newPerDayHelp}</p>
        </fieldset>
      </div>

      <div className="field">
        <fieldset className="field-set">
          <legend>{t.settings.language}</legend>
          <p className="field-help">{t.settings.languageHelp}</p>
          <div className="choices">
            {LANGUAGES.map(({ value, label }) => (
              <label key={value} className="choice">
                <input
                  type="radio"
                  name="language"
                  checked={settings.translationLanguage === value}
                  onChange={() => onChange({ translationLanguage: value })}
                />
                <span lang={value}>{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="field">
        <fieldset className="field-set">
          <legend>{t.settings.style}</legend>
          <p className="field-help">{t.settings.styleHelp}</p>
          <div className="choices">
            {APP_STYLES.map((style) => (
              <label key={style} className="choice">
                <input type="radio" name="style" checked={settings.style === style} onChange={() => onChange({ style })} />
                <span>{t.settings.styles[style]}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="field">
        <fieldset className="field-set">
          <legend>{t.settings.pronunciation}</legend>
          <p className="field-help">{t.settings.pronunciationHelp}</p>
          <div className="choices">
            {[
              { value: true, label: t.settings.show },
              { value: false, label: t.settings.hide },
            ].map(({ value, label }) => (
              <label key={label} className="choice">
                <input
                  type="radio"
                  name="showTransliteration"
                  checked={settings.showTransliteration === value}
                  onChange={() => onChange({ showTransliteration: value })}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="field">
        <fieldset className="field-set">
          <legend>{t.settings.backup}</legend>
          <p className="field-help">{t.settings.backupHelp}</p>
          <div className="actions">
            <button type="button" className="key key-secondary" onClick={exportBackup}>
              {t.settings.export}
            </button>
            <button type="button" className="key key-secondary" onClick={() => fileInput.current?.click()}>
              {t.settings.import}
            </button>
            <input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={importBackup} />
          </div>
          {message && (
            <p className="field-message" role="status">
              {message}
            </p>
          )}
        </fieldset>
      </div>

      <div className="field">
        <fieldset className="field-set">
          <legend>{t.settings.reset}</legend>
          <button type="button" className="key key-danger" onClick={resetProgress}>
            {t.settings.resetButton}
          </button>
        </fieldset>
      </div>

      <p className="about">{t.settings.about(total, dataset.datasetVersion)}</p>
    </section>
  )
}
