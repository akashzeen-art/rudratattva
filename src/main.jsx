import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { installAudioLifecycleGuards, installGestureAudioUnlock } from './audio/siteAudio'

// Prevent the browser from restoring a mid-page scroll on refresh / back.
if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
  window.history.scrollRestoration = 'manual'
}

installGestureAudioUnlock()
installAudioLifecycleGuards()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
