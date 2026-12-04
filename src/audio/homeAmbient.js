/**
 * Single shared home bed (mp3).
 * Warm muted during preloader (always allowed) → unmute/play when preloader ends.
 */
export const HOME_BG_AUDIO = 'https://bgaudios.b-cdn.net/play_720p.mp3'
export const BG_VOLUME = 0.22

let audio = null
let loud = false
let unlockBound = false
let retries = []

function clearRetries() {
  retries.forEach(clearTimeout)
  retries = []
}

function ensureAudio() {
  if (typeof Audio === 'undefined') return null
  if (audio) return audio

  const a = new Audio()
  a.preload = 'auto'
  a.loop = true
  a.playsInline = true
  a.setAttribute?.('playsinline', '')
  a.crossOrigin = 'anonymous'
  a.src = HOME_BG_AUDIO
  a.volume = BG_VOLUME
  a.muted = true
  // Keep in DOM — helps some browsers keep the element alive.
  a.setAttribute('aria-hidden', 'true')
  a.style.cssText =
    'position:fixed;left:0;bottom:0;width:1px;height:1px;opacity:0;pointer-events:none;z-index:-1'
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
  return Boolean(audio && !audio.paused && !audio.muted && audio.volume > 0.05)
}

function bindUnlockOnce() {
  if (unlockBound || typeof document === 'undefined') return
  unlockBound = true
  const unlock = () => {
    const a = ensureAudio()
    if (!a) return
    a.muted = false
    a.volume = BG_VOLUME
    const p = a.play()
    if (p && typeof p.then === 'function') {
      void p.then(() => {
        if (isAudible()) unbindUnlock()
      }).catch(() => {})
    }
  }
  document.addEventListener('pointerdown', unlock, { capture: true })
  document.addEventListener('click', unlock, { capture: true })
  document.addEventListener('touchstart', unlock, { capture: true })
  bindUnlockOnce._fn = unlock
}

function unbindUnlock() {
  if (!unlockBound) return
  unlockBound = false
  const unlock = bindUnlockOnce._fn
  if (!unlock) return
  document.removeEventListener('pointerdown', unlock, { capture: true })
  document.removeEventListener('click', unlock, { capture: true })
  document.removeEventListener('touchstart', unlock, { capture: true })
}

/** Prefetch + muted play while intro runs (autoplay-safe). */
export function warmHomeAmbient() {
  const a = ensureAudio()
  if (!a || loud) return
  a.muted = true
  a.volume = BG_VOLUME
  const p = a.play()
  if (p && typeof p.catch === 'function') p.catch(() => {})
}

/** Preloader finished → go loud. */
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

    // If unmuted play blocked, keep muted playing then try unmute again.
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

    bindUnlockOnce()
    return false
  }

  // If not buffered yet, wait for canplay then try.
  if (a.readyState < 2) {
    const onReady = () => {
      a.removeEventListener('canplay', onReady)
      void attempt()
    }
    a.addEventListener('canplay', onReady)
    try {
      a.load()
    } catch {
      /* ignore */
    }
  }

  void attempt()
  ;[60, 200, 500, 1000, 2000, 4000, 7000].forEach((ms) => {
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

export function stopHomeAmbient() {
  loud = false
  clearRetries()
  unbindUnlock()
  if (!audio) return
  try {
    audio.pause()
    audio.muted = true
  } catch {
    /* ignore */
  }
}

export function destroyHomeAmbient() {
  stopHomeAmbient()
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
