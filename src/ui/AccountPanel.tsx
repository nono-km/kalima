import { useState, type FormEvent } from 'react'
import { sendSignInCode, signOut, supabase, verifySignInCode } from '../storage/cloud'
import { useI18n } from './i18n'
import type { SyncStatus } from './useCloudSync'

interface AccountPanelProps {
  email: string | null
  status: SyncStatus
  lastSyncedAt: Date | null
}

/** Sign-in with a one-time code sent by email (works in the installed iPhone app, unlike links). */
export function AccountPanel({ email, status, lastSyncedAt }: AccountPanelProps) {
  const { t, language } = useI18n()
  const [address, setAddress] = useState('')
  const [codeSentTo, setCodeSentTo] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  if (!supabase) return null
  const client = supabase

  async function run(action: () => Promise<void>, errorMessage: string) {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (cause) {
      console.error(cause)
      setError(errorMessage)
    } finally {
      setBusy(false)
    }
  }

  function requestCode(event: FormEvent) {
    event.preventDefault()
    const target = address.trim()
    void run(async () => {
      await sendSignInCode(client, target)
      setCodeSentTo(target)
      setCode('')
    }, t.account.sendFailed)
  }

  function confirmCode(event: FormEvent) {
    event.preventDefault()
    if (!codeSentTo) return
    void run(() => verifySignInCode(client, codeSentTo, code.trim()), t.account.invalidCode)
  }

  const time = lastSyncedAt?.toLocaleTimeString(language === 'fr' ? 'fr-FR' : 'en-GB', { hour: '2-digit', minute: '2-digit' })
  const statusText = status === 'synced' ? t.account.status.synced(time ?? '') : t.account.status[status]

  return (
    <div className="field">
      <fieldset className="field-set">
        <legend>{t.account.title}</legend>
        {email ? (
          <>
            <p className="field-help">{t.account.signedInAs(email)}</p>
            {statusText && (
              <p className={status === 'error' ? 'field-message field-error' : 'field-message'} role="status">
                {statusText}
              </p>
            )}
            <button
              type="button"
              className="key key-secondary"
              onClick={() => {
                setCodeSentTo(null)
                void run(() => signOut(client), t.account.status.error)
              }}
            >
              {t.account.signOut}
            </button>
            <p className="field-help">{t.account.signOutNote}</p>
          </>
        ) : codeSentTo ? (
          <form className="account-form" onSubmit={confirmCode}>
            <p className="field-help">{t.account.codeSent(codeSentTo)}</p>
            <label className="input-label">
              {t.account.code}
              <input
                className="search code-input"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6,10}"
                maxLength={10}
                required
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
              />
            </label>
            <button type="submit" className="key key-primary" disabled={busy || code.length < 6}>
              {t.account.signIn}
            </button>
            <button type="button" className="link-button" onClick={() => setCodeSentTo(null)}>
              {t.account.otherEmail}
            </button>
            {error && <p className="field-message field-error">{error}</p>}
          </form>
        ) : (
          <form className="account-form" onSubmit={requestCode}>
            <p className="field-help">{t.account.intro}</p>
            <label className="input-label">
              {t.account.email}
              <input
                className="search"
                type="email"
                autoComplete="email"
                required
                value={address}
                onChange={(event) => setAddress(event.target.value)}
              />
            </label>
            <button type="submit" className="key key-primary" disabled={busy}>
              {busy ? t.account.sending : t.account.sendCode}
            </button>
            {error && <p className="field-message field-error">{error}</p>}
          </form>
        )}
      </fieldset>
    </div>
  )
}
