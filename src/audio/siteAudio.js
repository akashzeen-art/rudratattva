/** Shared unlock so preloader bell + home bg can play after one gesture. */

const BELL_SRC = '/audio/bell-sound.mp3?v=11'

let unlocked = false
const waiters = new Set()
let sharedCtx = null
let gestureArmed = false
let bellWarm = null
let bellPlayed = false
let bellDue = false

export function isAudioUnlocked() {
  return unlocked
}

export function markAudioUnlocked() {
  if (unlocked) return
  unlocked = true
  waiters.forEach((fn) => {
    try {
      fn()
    } catch {
      /* ignore */
    }
  })
  waiters.clear()
}

export function onAudioUnlocked(fn) {
  if (unlocked) {
    fn()
    return () => {}
  }
  waiters.add(fn)
  return () => waiters.delete(fn)
}

function getCtx() {
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return null
  if (!sharedCtx) sharedCtx = new AC()
  return sharedCtx
}

export async function unlockAudioFromGesture() {
  try {
    const ctx = getCtx()
    if (ctx) {
      if (ctx.state === 'suspended') await ctx.resume()
      const buf = ctx.createBuffer(1, 1, 22050)
      const src = ctx.createBufferSource()
      src.buffer = buf
      src.connect(ctx.destination)
      src.start(0)
      if (ctx.state === 'running') markAudioUnlocked()
    }
  } catch {
    /* ignore */
  }
}

/** Install once: any real user gesture unlocks audio (no UI). */
export function installGestureAudioUnlock() {
  if (typeof window === 'undefined' || gestureArmed) return
  gestureArmed = true
  const arm = () => {
    void unlockAudioFromGesture().then(() => {
      markAudioUnlocked()
      // Only ring if 3.9s cue already tried and browser blocked it.
      if (bellDue && !bellPlayed) void ringTempleBell()
    })
  }
  window.addEventListener('pointerdown', arm, { capture: true, passive: true })
  window.addEventListener('touchstart', arm, { capture: true, passive: true })
  window.addEventListener('keydown', arm, { capture: true, passive: true })
}

/**
 * Persistent muted video on document.body (same pattern as home BG).
 * Survives TempleIntro unmount so 3.9s unmute still has an element.
 */
export function ensureBellWarm() {
  if (typeof document === 'undefined') return null
  if (bellWarm && document.body.contains(bellWarm)) return bellWarm

  const v = document.createElement('video')
  v.src = BELL_SRC
  v.preload = 'auto'
  v.muted = true
  v.loop = true
  v.playsInline = true
  v.setAttribute('playsinline', '')
  v.setAttribute('webkit-playsinline', '')
  v.autoplay = true
  v.style.cssText = 'display:none;width:0;height:0;position:fixed;pointer-events:none'
  document.body.appendChild(v)
  const kick = () => {
    v.muted = true
    v.play().catch(() => {})
  }
  kick()
  v.addEventListener('canplay', kick)
  bellWarm = v
  return v
}

export async function ringTempleBell() {
  if (bellPlayed) return true
  bellDue = true
  ensureBellWarm()
  await unlockAudioFromGesture()

  // Always use a fresh element so we are not stuck at end-of-loop on the warmer.
  try {
    const v = document.createElement('video')
    v.src = `${BELL_SRC}&r=${Date.now()}`
    v.playsInline = true
    v.preload = 'auto'
    v.muted = true
    v.volume = 1
    v.style.cssText = 'display:none;width:0;height:0;position:fixed;pointer-events:none'
    document.body.appendChild(v)

    await new Promise((resolve) => {
      if (v.readyState >= 2) {
        resolve()
        return
      }
      v.addEventListener('canplay', () => resolve(), { once: true })
      window.setTimeout(resolve, 500)
    })

    // Muted start (allowed) → unmute while playing (home BG pattern).
    await v.play()
    await new Promise((r) => setTimeout(r, 40))
    v.muted = false
    if (v.paused) {
      v.muted = false
      await v.play()
    }

    if (!v.paused && !v.muted) {
      bellPlayed = true
      markAudioUnlocked()
      v.addEventListener('ended', () => {
        try {
          v.remove()
        } catch {
          /* ignore */
        }
      }, { once: true })
      return true
    }

    try {
      v.remove()
    } catch {
      /* ignore */
    }
  } catch {
    /* fall through */
  }

  try {
    const fresh = new Audio(BELL_SRC)
    fresh.playsInline = true
    fresh.volume = 1
    await fresh.play()
    bellPlayed = true
    markAudioUnlocked()
    return true
  } catch {
    return false
  }
}

export function resetBellForNextVisit() {
  bellPlayed = false
  bellDue = false
}

export async function playOnce(src, { volume = 1 } = {}) {
  const audio = new Audio(src)
  audio.preload = 'auto'
  audio.playsInline = true
  audio.muted = false
  audio.volume = volume
  try {
    audio.load()
    await audio.play()
    markAudioUnlocked()
    return audio
  } catch {
    return null
  }
}

export async function canAutoplayUnmuted() {
  try {
    if (typeof navigator !== 'undefined' && navigator.getAutoplayPolicy) {
      const policy = navigator.getAutoplayPolicy('mediaelement')
      if (policy === 'allowed') return true
      if (policy === 'disallowed') return false
    }
  } catch {
    /* ignore */
  }
  try {
    const a = new Audio()
    a.src =
      'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA'
    a.volume = 0.01
    await a.play()
    a.pause()
    markAudioUnlocked()
    return true
  } catch {
    return false
  }
}
