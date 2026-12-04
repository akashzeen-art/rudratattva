/**
 * Site audio — preloader bell + home bed.
 * Autoplay is attempted; Tap for sound unlocks reliably on domain.
 */

export const PRELOADER_AUDIO = '/audio/preloader-bell.mp3'
export const HOME_AUDIO = '/audio/home-ambient.mp3'

const PRELOADER_VOLUME = 0.8
const HOME_VOLUME = 0.2

let preloader = null
let home = null
let soundUnlocked = false
const unlockListeners = new Set()

function notifyUnlock() {
  soundUnlocked = true
  unlockListeners.forEach((fn) => {
    try {
      fn()
    } catch {
      /* ignore */
    }
  })
}

export function isSoundUnlocked() {
  return soundUnlocked
}

export function onSoundUnlocked(fn) {
  if (soundUnlocked) {
    fn()
    return () => {}
  }
  unlockListeners.add(fn)
  return () => unlockListeners.delete(fn)
}

function makePlayer(src, volume) {
  const v = document.createElement('video')
  v.src = src
  v.preload = 'auto'
  v.loop = true
  v.playsInline = true
  v.setAttribute('playsinline', '')
  v.setAttribute('webkit-playsinline', '')
  v.autoplay = true
  v.controls = false
  v.disablePictureInPicture = true
  v.muted = false
  v.volume = volume
  v.width = 220
  v.height = 160
  v.style.cssText =
    'position:fixed;left:0;bottom:0;width:220px;height:160px;opacity:0.001;pointer-events:none;z-index:-1'
  document.body.appendChild(v)
  if (typeof window !== 'undefined') {
    window.__rudraAudio = window.__rudraAudio || {}
  }
  return v
}

function kick(el, volume) {
  if (!el) return
  el.muted = false
  el.volume = volume
  const tryPlay = () => {
    const p = el.play()
    if (!p || typeof p.then !== 'function') return
    p.then(() => {
      el.muted = false
      el.volume = volume
      if (!el.paused && !el.muted) notifyUnlock()
    }).catch(() => {
      el.muted = true
      el.play().catch(() => {})
    })
  }
  tryPlay()
  el.addEventListener('canplay', tryPlay, { once: true })
  el.addEventListener('loadeddata', tryPlay, { once: true })
}

/** Call from a real click/tap — starts/unmutes whichever track is current. */
export function unlockSoundFromTap() {
  if (typeof document === 'undefined') return false

  if (!preloader && !home) {
    // Preloader path: ensure bell is ready inside this gesture.
    preloader = makePlayer(PRELOADER_AUDIO, PRELOADER_VOLUME)
    if (typeof window !== 'undefined') {
      window.__rudraAudio = window.__rudraAudio || {}
      window.__rudraAudio.preloader = preloader
    }
  }

  if (preloader) {
    preloader.muted = false
    preloader.volume = PRELOADER_VOLUME
    try {
      preloader.currentTime = preloader.currentTime || 0
    } catch {
      /* ignore */
    }
    const p = preloader.play()
    if (p && typeof p.catch === 'function') p.catch(() => {})
  }

  if (home) {
    home.muted = false
    home.volume = HOME_VOLUME
    const p = home.play()
    if (p && typeof p.catch === 'function') p.catch(() => {})
  }

  notifyUnlock()
  return true
}

export function startPreloaderSound() {
  if (typeof document === 'undefined' || !document.body) return
  if (home) {
    try {
      home.pause()
    } catch {
      /* ignore */
    }
  }
  if (!preloader && typeof window !== 'undefined' && window.__rudraEarlyPreloader) {
    preloader = window.__rudraEarlyPreloader
    window.__rudraEarlyPreloader = null
    window.__rudraAudio = window.__rudraAudio || {}
    window.__rudraAudio.preloader = preloader
  }
  if (!preloader) {
    preloader = makePlayer(PRELOADER_AUDIO, PRELOADER_VOLUME)
    if (typeof window !== 'undefined') window.__rudraAudio.preloader = preloader
  }
  kick(preloader, PRELOADER_VOLUME)
}

export function stopPreloaderSound() {
  if (!preloader) return
  try {
    preloader.pause()
    preloader.remove()
  } catch {
    /* ignore */
  }
  preloader = null
  if (typeof window !== 'undefined' && window.__rudraAudio) {
    window.__rudraAudio.preloader = null
  }
}

export function startHomeSound() {
  if (typeof document === 'undefined' || !document.body) return
  stopPreloaderSound()
  if (!home) {
    home = makePlayer(HOME_AUDIO, HOME_VOLUME)
    if (typeof window !== 'undefined') window.__rudraAudio.home = home
  }
  kick(home, HOME_VOLUME)
  // If user already tapped during preloader, start home loud inside that unlock state.
  if (soundUnlocked) {
    home.muted = false
    home.volume = HOME_VOLUME
    const p = home.play()
    if (p && typeof p.catch === 'function') p.catch(() => {})
  }
}

export function stopHomeSound() {
  if (!home) return
  try {
    home.pause()
    home.remove()
  } catch {
    /* ignore */
  }
  home = null
  if (typeof window !== 'undefined' && window.__rudraAudio) {
    window.__rudraAudio.home = null
  }
}

export function stopAllSounds() {
  stopPreloaderSound()
  stopHomeSound()
}
