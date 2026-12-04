import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { startPreloaderSound } from './audio/siteSounds'

// Prevent the browser from restoring a mid-page scroll on refresh / back.
if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
  window.history.scrollRestoration = 'manual'
}

// Adopt early HTML kick (or start fresh) on home only.
if (typeof window !== 'undefined' && (window.location.pathname === '/' || window.location.pathname === '')) {
  startPreloaderSound()
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
