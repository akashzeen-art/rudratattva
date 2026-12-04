/**
 * Home ambient — same idea as myastrosutra HomeAmbientAudio:
 * new Audio(src) → when preloader done → play(); if blocked → next click.
 *
 * Prefer a real .mp3 URL (friend's site). .mp4 play_720p is less reliable in Audio().
 */
export const HOME_BG_AUDIO =
  'https://vz-14f80ac3-42d.b-cdn.net/3a21d632-f976-422c-b91d-000c3278872e/play_720p.mp4'

export const BG_VOLUME = 0.18

let shared = null

export function getHomeAmbientAudio() {
  if (typeof Audio === 'undefined') return null
  if (shared) return shared
  const audio = new Audio(HOME_BG_AUDIO)
  audio.preload = 'auto'
  audio.loop = true
  audio.volume = BG_VOLUME
  shared = audio
  return audio
}

/** Optional Tap for sound — primes play() inside a user gesture. */
export function primeHomeAmbientFromGesture() {
  const audio = getHomeAmbientAudio()
  if (!audio) return false
  try {
    audio.muted = false
    audio.volume = 0.001
    const p = audio.play()
    if (p && typeof p.catch === 'function') p.catch(() => {})
    return true
  } catch {
    return false
  }
}

export function startHomeAmbientLoud() {
  const audio = getHomeAmbientAudio()
  if (!audio) return
  audio.muted = false
  audio.volume = BG_VOLUME
  const p = audio.play()
  if (p && typeof p.then === 'function') {
    void p.catch(() => {
      const unlock = () => {
        audio.muted = false
        audio.volume = BG_VOLUME
        audio.play().catch(() => {})
      }
      document.addEventListener('pointerdown', unlock, { once: true, capture: true })
      document.addEventListener('click', unlock, { once: true, capture: true })
    })
  }
}

export function warmHomeAmbient() {
  // Prefetch only — loud start waits for preloader (friend pattern).
  getHomeAmbientAudio()
}

export function stopHomeAmbient() {
  if (!shared) return
  try {
    shared.pause()
  } catch {
    /* ignore */
  }
}

export function destroyHomeAmbient() {
  stopHomeAmbient()
  if (!shared) return
  try {
    shared.pause()
    shared.src = ''
  } catch {
    /* ignore */
  }
  shared = null
}
