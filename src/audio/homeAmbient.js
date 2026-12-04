/**
 * Home ambient — myastrosutra pattern with a real .mp3 bed.
 * new Audio(src) → preloader done → play(); if blocked → next click.
 */
export const HOME_BG_AUDIO = 'https://bgaudios.b-cdn.net/play_720p.mp3'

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
