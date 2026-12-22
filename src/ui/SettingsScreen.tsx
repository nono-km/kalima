import { useRef, useState, type ChangeEvent } from 'react'
import { GOAL_PRESETS, NEW_CARDS_PER_DAY_PRESETS, type Settings } from '../domain/settings'
import type { TranslationLanguage } from '../domain/vocab'
import { emptyAppData, fromStored, InvalidAppDataError, toStored, type AppData } from '../storage/appData'
import { formatInteger, formatPercent } from './format'
import { dataset } from './vocabulary'

interface SettingsScreenProps {
  data: AppData
  onChange: (changes: Partial<Settings>) => void
  onReplaceData: (data: AppData) => void
}

const LANGUAGES: { value: TranslationLanguage; label: string }[] = [
  { value: 'fr', label: 'Français' },
  { value: 'en', label: 'English' },
]

export function SettingsScreen({ data, onChange, onReplaceData }: SettingsScreenProps) {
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
    link.download = `quran-vocab-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    // Revoking immediately can cancel the download in Safari.
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    setMessage('Sauvegarde téléchargée.')
  }

  async function importBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const imported = fromStored(JSON.parse(await file.text()))
      if (!window.confirm('Remplacer votre progression actuelle par celle de la sauvegarde ?')) return
      onReplaceData(imported)
      setMessage(`Sauvegarde restaurée : ${formatInteger(Object.keys(imported.cards).length)} mots étudiés.`)
    } catch (error) {
      const reason = error instanceof InvalidAppDataError ? error.message : 'Le fichier n’est pas un JSON valide.'
      setMessage(`Import impossible. ${reason}`)
    }
  }

  function resetProgress() {
    if (!window.confirm('Effacer toute votre progression ? Les réglages seront conservés. Cette action est définitive.')) return
    onReplaceData({ ...emptyAppData(), settings })
    setMessage('Progression effacée.')
  }

  return (
    <section className="settings">
      <fieldset className="field">
        <legend>Objectif de vocabulaire</legend>
        <p className="field-help">Les mots sont introduits du plus fréquent au moins fréquent.</p>
        <div className="choices">
          {goalOptions.map((goal) => (
            <label key={goal} className="choice">
              <input type="radio" name="goal" checked={settings.goal === goal} onChange={() => onChange({ goal })} />
              <span>
                {formatInteger(goal)} mots
                <small>{formatPercent(coverageOf(goal))} du texte</small>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="field">
        <legend>Nouveaux mots par jour</legend>
        <div className="choices">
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
        <p className="field-help">Chaque nouveau mot entraîne des révisions les jours suivants : 10 par jour est un bon rythme.</p>
      </fieldset>

      <fieldset className="field">
        <legend>Langue des traductions</legend>
        <div className="choices">
          {LANGUAGES.map(({ value, label }) => (
            <label key={value} className="choice">
              <input
                type="radio"
                name="language"
                checked={settings.translationLanguage === value}
                onChange={() => onChange({ translationLanguage: value })}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="field">
        <legend>Prononciation</legend>
        <p className="field-help">
          Translittération affichée au verso, sous le mot arabe, après avoir essayé de le lire. Générée automatiquement à
          partir des voyelles : c’est une aide, pas une référence.
        </p>
        <div className="choices">
          {[
            { value: true, label: 'Afficher' },
            { value: false, label: 'Masquer' },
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

      <fieldset className="field">
        <legend>Sauvegarde</legend>
        <p className="field-help">
          Votre progression est enregistrée dans ce navigateur uniquement. Exportez-la régulièrement, surtout sur iPhone,
          où Safari peut effacer les données d’un site non utilisé pendant plusieurs jours.
        </p>
        <div className="actions">
          <button type="button" className="key key-secondary" onClick={exportBackup}>
            Exporter la progression
          </button>
          <button type="button" className="key key-secondary" onClick={() => fileInput.current?.click()}>
            Importer une sauvegarde
          </button>
          <input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={importBackup} />
        </div>
        {message && (
          <p className="field-message" role="status">
            {message}
          </p>
        )}
      </fieldset>

      <fieldset className="field">
        <legend>Réinitialiser</legend>
        <button type="button" className="key key-danger" onClick={resetProgress}>
          Effacer la progression
        </button>
      </fieldset>

      <p className="about">
        {formatInteger(total)} lemmes, dataset v{dataset.datasetVersion}. Traductions établies par comparaison de sources
        (Quranic Arabic Corpus, QuranicWords…), sans validation exhaustive par un spécialiste.
      </p>
    </section>
  )
}
