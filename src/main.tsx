import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/amiri-quran/400.css'
import '@fontsource/space-grotesk/500.css'
import '@fontsource/space-grotesk/700.css'
import './index.css'
import App from './App.tsx'

// The app keeps a single size, like a native app. iOS Safari ignores
// "user-scalable=no", so pinch-zoom gestures are cancelled here as well.
for (const type of ['gesturestart', 'gesturechange']) {
  document.addEventListener(type, (event) => event.preventDefault(), { passive: false })
}

// Installed on the iOS home screen, the app covers the whole screen, but iOS 26 reports
// a shorter viewport, which left a gap under the tab bar. There, the app takes the
// screen's own height instead (iOS keeps screen.width/height in portrait values).
const isHomeScreenApp = (navigator as Navigator & { standalone?: boolean }).standalone === true
function fitToScreen() {
  const portrait = matchMedia('(orientation: portrait)').matches
  const screenHeight = portrait ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height)
  const root = document.documentElement.style
  if (screenHeight > window.innerHeight) root.setProperty('--app-height', `${screenHeight}px`)
  else root.removeProperty('--app-height')
}
if (isHomeScreenApp) {
  fitToScreen()
  window.addEventListener('resize', fitToScreen)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
