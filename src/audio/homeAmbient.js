/**
 * Home ambient mp3.
 *
 * Domain browsers block unmuted autoplay with zero gestures. Strategy:
 * 1) Mount during preloader, start muted (always allowed) + try tiny unmuted play
 * 2) Any real pointer during intro silently calls play() on THIS element (unlocks it)
 * 3) When preloader ends → raise volume (feels automatic after intro)
 */
export const HOME_BG_AUDIO = 'https://bgaudios.b-cdn.net/play_720p.mp3'
export const BG_VOLUME = 0.28

let audio = null
let loud = false
let unlockBound = false
let mounts = 0
let retries = []

function clearRetries() {
  retries.forEach(clearTimeout)
  retries = []
}

function ensureAudio() {
  if (typeof Audio === 'undefined') return null
  if (audio) return audio

  const a = new Audio(HOME_BG_AUDIO)
  a.preload = 'auto'
  a.loop = true
  a.playsInline = true
  a.setAttribute?.('playsinline', '')
  a.volume = BG_VOLUME
  a.muted = true
  a.setAttribute('aria-hidden', 'true')
  a.style.cssText =
    'position:fixed;left:0;bottom:0;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:-1'
  try {
    document.body.appendChild(a)
  } catch {
    /* ignore */
  }
  try {
    a.load()
  } catch {
    /* ignore */
  }
  audio = a
  return a
}

function isAudible() {
  return Boolean(audio && !audio.paused && !audio.muted && audio.volume >= 0.08)
}

function bindUnlock() {
  if (unlockBound || typeof document === 'undefined') return
  unlockBound = true
  const unlock = () => {
    const a = ensureAudio()
    if (!a) return
    // Must call play() inside the gesture — unlocks this element for later loud play.
    a.muted = false
    a.volume = loud ? BG_VOLUME : 0.001
    const p = a.play()
    if (p && typeof p.catch === 'function') {
      void p.catch(() => {
        a.muted = true
        a.volume = BG_VOLUME
        a.play().catch(() => {})
      })
    }
    if (loud) {
      window.setTimeout(() => {
        if (isAudible()) unbindUnlock()
      }, 0)
    }
  }
  document.addEventListener('pointerdown', unlock, true)
  document.addEventListener('touchstart', unlock, true)
  document.addEventListener('click', unlock, true)
  bindUnlock._fn = unlock
}

function unbindUnlock() {
  if (!unlockBound) return
  unlockBound = false
  const unlock = bindUnlock._fn
  if (!unlock) return
  document.removeEventListener('pointerdown', unlock, true)
  document.removeEventListener('touchstart', unlock, true)
  document.removeEventListener('click', unlock, true)
}

/** Call while preloader is showing. */
export function warmHomeAmbient() {
  mounts += 1
  const a = ensureAudio()
  if (!a) return

  // 1) Try unmuted near-silent (works on localhost / high MEI domains).
  a.loop = true
  a.muted = false
  a.volume = 0.001
  const tryUnmuted = a.play()
  if (tryUnmuted && typeof tryUnmuted.then === 'function') {
    void tryUnmuted.catch(() => {
      // 2) Fallback: muted play (always allowed on domain).
      if (loud) return
      a.muted = true
      a.volume = BG_VOLUME
      a.play().catch(() => {})
    })
  }

  bindUnlock()
}

/**
 * Sync — call from preloader pointerdown (no UI needed).
 * This is what makes domain autoplay work after intro.
 */
export function primeHomeAmbientFromGesture() {
  const a = ensureAudio()
  if (!a) return false
  try {
    a.loop = true
    a.muted = false
    a.volume = loud ? BG_VOLUME : 0.001
    const p = a.play()
    if (p && typeof p.catch === 'function') p.catch(() => {})
    return true
  } catch {
    return false
  }
}

/** Preloader finished → audible on hero. */
export function startHomeAmbientLoud() {
  const a = ensureAudio()
  if (!a) return
  loud = true
  clearRetries()

  const attempt = async () => {
    if (!audio) return false
    try {
      audio.muted = false
      audio.volume = BG_VOLUME
      await audio.play()
      if (isAudible()) {
        unbindUnlock()
        return true
      }
    } catch {
      /* fall through */
    }
    try {
      audio.muted = true
      await audio.play()
      audio.muted = false
      audio.volume = BG_VOLUME
      if (audio.paused) await audio.play()
      if (isAudible()) {
        unbindUnlock()
        return true
      }
    } catch {
      /* fall through */
    }
    bindUnlock()
    return false
  }

  void attempt()
  ;[50, 150, 400, 900, 1800, 3500, 6000].forEach((ms) => {
    retries.push(
      window.setTimeout(() => {
        if (!loud) return
        if (isAudible()) {
          unbindUnlock()
          return
        }
        void attempt()
      }, ms),
    )
  })
}

export function releaseHomeAmbient() {
  mounts = Math.max(0, mounts - 1)
  if (mounts > 0) return
  loud = false
  clearRetries()
  unbindUnlock()
  if (!audio) return
  try {
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
    audio.remove()
  } catch {
    /* ignore */
  }
  audio = null
}
