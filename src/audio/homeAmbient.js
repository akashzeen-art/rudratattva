/** Home-page ambient bed — muted warm during intro, loud the instant preloader ends. */

const HOME_BG_AUDIO =
  'https://vz-14f80ac3-42d.b-cdn.net/3a21d632-f976-422c-b91d-000c3278872e/play_720p.mp4'

const BG_VOLUME = 0.18

let el = null
let loud = false
let gestureBound = false
let retryTimers = []

function ensureEl() {
  if (typeof document === 'undefined') return null
  if (el && document.body.contains(el)) return el

  const a = document.createElement('audio')
  a.src = HOME_BG_AUDIO
  a.preload = 'auto'
  a.loop = true
  a.playsInline = true
  a.setAttribute('playsinline', '')
  a.setAttribute('aria-hidden', 'true')
  // Tiny on-screen box — some browsers refuse display:none / 0×0 media.
  a.style.cssText =
    'position:fixed;left:0;bottom:0;width:1px;height:1px;opacity:0.01;pointer-events:none;z-index:-1'
  document.body.appendChild(a)
  el = a
  return a
}

function clearRetries() {
  retryTimers.forEach(clearTimeout)
  retryTimers = []
}

function bindGestureUnlock() {
  if (gestureBound || typeof window === 'undefined') return
  gestureBound = true
  const unlock = () => {
    const a = ensureEl()
    if (!a) return
    a.muted = false
    a.volume = loud ? BG_VOLUME : 0.001
    const p = a.play()
    if (p && typeof p.catch === 'function') p.catch(() => {})
    if (loud && !a.paused && !a.muted) unbindGestureUnlock()
  }
  window.addEventListener('pointerdown', unlock, true)
  window.addEventListener('touchstart', unlock, true)
  window.addEventListener('click', unlock, true)
  window.addEventListener('keydown', unlock, true)
  bindGestureUnlock._unlock = unlock
}

function unbindGestureUnlock() {
  if (!gestureBound || typeof window === 'undefined') return
  gestureBound = false
  const unlock = bindGestureUnlock._unlock
  if (!unlock) return
  window.removeEventListener('pointerdown', unlock, true)
  window.removeEventListener('touchstart', unlock, true)
  window.removeEventListener('click', unlock, true)
  window.removeEventListener('keydown', unlock, true)
}

/** Call on Home mount — starts muted (always allowed) so loud unmute is instant later. */
export function warmHomeAmbient() {
  const a = ensureEl()
  if (!a) return
  loud = false
  a.muted = true
  a.volume = BG_VOLUME
  const p = a.play()
  if (p && typeof p.catch === 'function') {
    p.catch(() => {
      bindGestureUnlock()
    })
  }
  bindGestureUnlock()
}

/**
 * MUST run inside pointerdown/click (preloader "Tap for sound").
 * Unlocks this element so hero ambient can start loud after intro with no extra tap.
 */
export function primeHomeAmbientFromGesture() {
  const a = ensureEl()
  if (!a) return false
  try {
    a.loop = true
    // Stay near-silent during intro; loud kick happens on preloader complete.
    a.muted = false
    a.volume = 0.001
    const p = a.play()
    if (p && typeof p.catch === 'function') {
      void p.catch(() => {
        try {
          a.muted = true
          a.volume = BG_VOLUME
          void a.play()
        } catch {
          /* ignore */
        }
      })
    }
    return true
  } catch {
    return false
  }
}

/**
 * Preloader just finished — raise to audible NOW.
 * Tries: unmute playing element → unmuted play → muted play then unmute → gesture fallback.
 */
export function startHomeAmbientLoud() {
  const a = ensureEl()
  if (!a) return
  loud = true
  clearRetries()

  const attempt = async () => {
    if (!el) return false
    try {
      el.muted = false
      el.volume = BG_VOLUME
      await el.play()
      if (!el.paused && !el.muted && el.volume > 0) {
        unbindGestureUnlock()
        return true
      }
    } catch {
      /* fall through */
    }

    try {
      el.muted = true
      el.volume = BG_VOLUME
      await el.play()
      el.muted = false
      el.volume = BG_VOLUME
      if (el.paused) await el.play()
      if (!el.paused && !el.muted) {
        unbindGestureUnlock()
        return true
      }
    } catch {
      /* fall through */
    }

    bindGestureUnlock()
    return false
  }

  void attempt()
  ;[80, 250, 600, 1200, 2500, 5000].forEach((ms) => {
    retryTimers.push(
      window.setTimeout(() => {
        if (!loud) return
        if (el && !el.paused && !el.muted) {
          unbindGestureUnlock()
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
  unbindGestureUnlock()
  if (!el) return
  try {
    el.pause()
    el.muted = true
  } catch {
    /* ignore */
  }
}

export function destroyHomeAmbient() {
  stopHomeAmbient()
  if (!el) return
  try {
    el.removeAttribute('src')
    el.load()
    el.remove()
  } catch {
    /* ignore */
  }
  el = null
}
