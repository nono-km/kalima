import type { Session } from '@supabase/supabase-js'
import { useCallback, useEffect, useRef, useState } from 'react'
import { toStored, type AppData } from '../storage/appData'
import { pullProgress, pushProgress, supabase } from '../storage/cloud'
import { mergeAppData } from '../storage/merge'

export type SyncStatus = 'idle' | 'synced' | 'offline' | 'error'

/** Local changes are sent after this quiet period, so a session does not sync on every answer. */
const SYNC_DELAY_MS = 3000

const sameContent = (a: AppData, b: AppData) => {
  const { savedAt: _a, ...left } = toStored(a)
  const { savedAt: _b, ...right } = toStored(b)
  return JSON.stringify(left) === JSON.stringify(right)
}

/**
 * Signed-in only: keeps the local progress and the cloud copy in step.
 * Each sync downloads the cloud copy, merges it into the local data and uploads the
 * result, so reviews made on another device are never overwritten.
 */
export function useCloudSync(data: AppData, setData: (update: (current: AppData) => AppData) => void) {
  const [session, setSession] = useState<Session | null>(null)
  const [status, setStatus] = useState<SyncStatus>('idle')
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null)
  const latest = useRef(data)
  const running = useRef(false)
  /** Set after an import or a reset: the next sync replaces the cloud copy instead of merging. */
  const overwriteNext = useRef(false)
  const userId = session?.user.id

  useEffect(() => {
    latest.current = data
  }, [data])

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data: { session } }) => setSession(session))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setSession(session))
    return () => listener.subscription.unsubscribe()
  }, [])

  const sync = useCallback(async () => {
    if (!supabase || !userId || running.current) return
    running.current = true
    try {
      if (overwriteNext.current) {
        overwriteNext.current = false
        await pushProgress(supabase, userId, latest.current)
      } else {
        const remote = await pullProgress(supabase, userId)
        if (remote) setData((current) => {
          const merged = mergeAppData(current, remote)
          return sameContent(merged, current) ? current : merged
        })
        const merged = remote ? mergeAppData(latest.current, remote) : latest.current
        if (!remote || !sameContent(merged, remote)) await pushProgress(supabase, userId, merged)
      }
      setStatus('synced')
      setLastSyncedAt(new Date())
    } catch (error) {
      console.error('Sync failed', error)
      setStatus(navigator.onLine ? 'error' : 'offline')
    } finally {
      running.current = false
    }
  }, [userId, setData])

  // Sync when signing in or opening the app signed in, and when coming back to the app.
  useEffect(() => {
    if (!userId) return
    // Scheduled rather than called inline: the sync updates state once the network answers.
    const initial = setTimeout(() => void sync(), 0)
    const onVisible = () => {
      if (document.visibilityState === 'visible') void sync()
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onVisible)
    return () => {
      clearTimeout(initial)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onVisible)
    }
  }, [userId, sync])

  // Send local changes after a quiet period.
  useEffect(() => {
    if (!userId) return
    const timer = setTimeout(() => void sync(), SYNC_DELAY_MS)
    return () => clearTimeout(timer)
  }, [data, userId, sync])

  const replaceCloudOnNextSync = useCallback(() => {
    overwriteNext.current = true
  }, [])

  return {
    available: supabase !== null,
    email: session?.user.email ?? null,
    status,
    lastSyncedAt,
    replaceCloudOnNextSync,
  }
}
