import { useState } from 'react'
import { useI18n } from './i18n'
import { isSpeechSupported, speakArabic } from './speech'

/** "Écouter" pill: reads an Arabic text aloud. Never propagates the click to the card. */
export function ListenButton({ text }: { text: string }) {
  const { t } = useI18n()
  const [noVoice, setNoVoice] = useState(false)
  if (!isSpeechSupported()) return null
  return (
    <>
      <button
        type="button"
        className="listen-button"
        onClick={(event) => {
          event.stopPropagation()
          setNoVoice(!speakArabic(text))
        }}
        aria-keyshortcuts="L"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
        </svg>
        {t.common.listen}
      </button>
      {noVoice && <p className="card-caution">{t.common.noArabicVoice}</p>}
    </>
  )
}
