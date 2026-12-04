/**
 * Exact myastrosutra audio strategy, adapted to our GSAP intro:
 *
 * Their LoadingOverlay starts an unmuted media element immediately (video).
 * That is what unlocks domain autoplay. Then HomeAmbientAudio plays the mp3
 * after preloader-complete.
 *
 * We don't have a preloader video, so we start THIS mp3 the same way their
 * video T() works — at intro mount — then keep it going on the hero.
 */
export const HOME_BG_AUDIO = 'https://bgaudios.b-cdn.net/play_720p.mp3'
export const BG_VOLUME = 0.18

let audio = null
let gestureUnmuteBound = false

function ensureAudio() {
  if (typeof Audio === 'undefined') return null
  if (audio) return audio
  const a = new Audio(HOME_BG_AUDIO)
  a.preload = 'auto'
  a.loop = true
  a.playsInline = true
  a.setAttribute?.('playsinline', '')
  a.volume = BG_VOLUME
  audio = a
  return a
}

function bindGestureUnmute(el) {
  if (gestureUnmuteBound || !el) return
  gestureUnmuteBound = true
  const unmute = () => {
    if (!el) return
    el.muted = false
    el.volume = BG_VOLUME
    el.play().catch(() => {})
  }
  // Same event list as myastrosutra LoadingOverlay.
  ;['pointerdown', 'touchstart', 'keydown', 'click'].forEach((type) => {
    document.addEventListener(type, unmute, { once: true, capture: true })
  })
}

/**
 * Call as soon as Home/preloader mounts — copy of their video T():
 * try unmuted play → else muted play + unmute on next gesture.
 */
export function beginPreloaderSoundtrack() {
  const el = ensureAudio()
  if (!el) return

  el.loop = true
  el.muted = false
  el.volume = BG_VOLUME

  const start = async () => {
    el.muted = false
    el.volume = BG_VOLUME
    try {
      await el.play()
    } catch {
      el.muted = true
      try {
        await el.play()
      } catch {
        /* ignore */
      }
      bindGestureUnmute(el)
    }
  }

  void start()
}

/** myastrosutra HomeAmbientAudio playMantra — after preloader event. */
export async function playHomeAmbient() {
  const el = ensureAudio()
  if (!el) return
  el.muted = false
  el.volume = BG_VOLUME
  try {
    await el.play()
  } catch {
    bindGestureUnmute(el)
  }
}

/** Soften under temple bell, then restore. */
export function duckHomeAmbient(on) {
  if (!audio) return
  audio.volume = on ? 0.06 : BG_VOLUME
}

export function stopHomeAmbient() {
  if (!audio) return
  try {
    audio.pause()
  } catch {
    /* ignore */
  }
}

export function destroyHomeAmbient() {
  stopHomeAmbient()
  if (!audio) return
  try {
    audio.pause()
    audio.src = ''
  } catch {
    /* ignore */
  }
  audio = null
  gestureUnmuteBound = false
}

// Back-compat aliases used by TempleIntro
export function warmHomeAmbient() {
  beginPreloaderSoundtrack()
}
export function startHomeAmbientLoud() {
  void playHomeAmbient()
}
export function primeHomeAmbientFromGesture() {
  const el = ensureAudio()
  if (!el) return false
  el.muted = false
  el.volume = BG_VOLUME
  const p = el.play()
  if (p && typeof p.catch === 'function') p.catch(() => {})
  return true
}
export function releaseHomeAmbient() {
  destroyHomeAmbient()
}
