// Detects a newer deployed version. A home-screen web app on iOS resumes the page kept
// in memory instead of reloading it, so a new version would never show up on its own.

import { useEffect, useState } from 'react'

/** Entry script of a built page ("./assets/index-<hash>.js"); null for a dev page. */
export function entryScript(html: string): string | null {
  return /<script\b[^>]*\bsrc="([^"]*\/assets\/[^"]+\.js)"/.exec(html)?.[1] ?? null
}

/** True once the server holds a page whose entry script differs from the running one. */
export function useUpdateAvailable(): boolean {
  const [available, setAvailable] = useState(false)

  useEffect(() => {
    const running = document.querySelector('script[type="module"][src]')?.getAttribute('src')
    if (!running || !entryScript(`<script src="${running}">`)) return // dev server: nothing to compare

    async function check() {
      if (document.visibilityState !== 'visible') return
      try {
        // "reload" skips the HTTP cache and refreshes it, so the reload that follows
        // gets the new page too.
        const response = await fetch('./', { cache: 'reload' })
        const latest = entryScript(await response.text())
        if (latest && latest !== running) setAvailable(true)
      } catch {
        // Offline or server unreachable: try again next time the app comes back.
      }
    }

    void check()
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [])

  return available
}
