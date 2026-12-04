/**
 * Site audio for localhost + gems-jewels.com
 *
 * Uses a real <video> (200×140+) so Chrome can build Media Engagement Index
 * after one successful play — later visits get unmuted autoplay without a tap.
 * Same-origin files avoid CDN/CORS flakiness on the live domain.
 */

export const PRELOADER_AUDIO = '/audio/preloader-bell.mp3'
export const HOME_AUDIO = '/audio/home-ambient.mp3'

const PRELOADER_VOLUME = 0.8
const HOME_VOLUME = 0.2

let preloader = null
let home = null
let unlockArmed = false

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
  // Chrome MEI only counts media larger than 200×140.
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

function armGestureUnlock() {
  if (unlockArmed || typeof document === 'undefined') return
  unlockArmed = true
  const unlock = () => {
    if (preloader) {
      preloader.muted = false
      preloader.volume = PRELOADER_VOLUME
      void preloader.play().catch(() => {})
    }
    if (home) {
      home.muted = false
      home.volume = HOME_VOLUME
      void home.play().catch(() => {})
    }
  }
  ;['pointerdown', 'touchstart', 'keydown', 'click'].forEach((type) => {
    document.addEventListener(type, unlock, { capture: true })
  })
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
    }).catch(() => {
      // Domain Chrome without MEI: keep ready, unlock on next real gesture.
      armGestureUnlock()
      el.muted = true
      el.play().catch(() => {})
    })
  }

  tryPlay()
  el.addEventListener('canplay', tryPlay, { once: true })
  el.addEventListener('loadeddata', tryPlay, { once: true })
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
  // Reuse the early index.html player if it already started (domain-friendly).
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
