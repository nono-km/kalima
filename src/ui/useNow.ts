import { useEffect, useState } from 'react'

/** Current time, refreshed periodically and when the app comes back to the foreground. */
export function useNow(intervalMs = 30_000): Date {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const refresh = () => setNow(new Date())
    const timer = window.setInterval(refresh, intervalMs)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [intervalMs])

  return now
}

/** The most recent of two instants (null-safe). */
export const latest = (a: Date, b: Date | null): Date => (b && b > a ? b : a)
