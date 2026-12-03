/** Shared unlock so preloader bell + home bg can play after one gesture. */

const BELL_SRC = '/audio/bell-sound.mp3?v=12'

let unlocked = false
const waiters = new Set()
let sharedCtx = null
let gestureArmed = false
let bellWarm = null
let bellRingEl = null
let bellPlayed = false
let bellDue = false
let stopInstalled = false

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

function silenceEl(el) {
  if (!el) return
  try {
    el.pause()
    el.muted = true
    el.loop = false
    el.currentTime = 0
  } catch {
    /* ignore */
  }
}

/** Hard-stop bell warmer + ring clips left on document.body. */
export function stopBellAudio() {
  silenceEl(bellWarm)
  silenceEl(bellRingEl)
  try {
    bellWarm?.remove()
  } catch {
    /* ignore */
  }
  try {
    bellRingEl?.remove()
  } catch {
    /* ignore */
  }
  bellWarm = null
  bellRingEl = null
  bellDue = false

  // Sweep any leftover hidden bell videos/audio from earlier attempts.
  try {
    document.querySelectorAll('video, audio').forEach((el) => {
      const src = el.currentSrc || el.src || ''
      if (!src.includes('bell-sound')) return
      silenceEl(el)
      try {
        el.remove()
      } catch {
        /* ignore */
      }
    })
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
      if (bellDue && !bellPlayed) void ringTempleBell()
    })
  }
  window.addEventListener('pointerdown', arm, { capture: true, passive: true })
  window.addEventListener('touchstart', arm, { capture: true, passive: true })
  window.addEventListener('keydown', arm, { capture: true, passive: true })
}

/** Stop orphan media when tab hides / page unloads. */
export function installAudioLifecycleGuards() {
  if (typeof window === 'undefined' || stopInstalled) return
  stopInstalled = true

  const onHide = () => {
    if (document.visibilityState === 'hidden') stopBellAudio()
  }
  window.addEventListener('pagehide', stopBellAudio)
  window.addEventListener('beforeunload', stopBellAudio)
  document.addEventListener('visibilitychange', onHide)
}

/**
 * Short-lived muted warmer only during preloader (removed after ring / stop).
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
    if (!bellWarm) return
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

  try {
    const v = document.createElement('video')
    v.src = `${BELL_SRC}&r=${Date.now()}`
    v.playsInline = true
    v.preload = 'auto'
    v.muted = true
    v.loop = false
    v.volume = 1
    v.style.cssText = 'display:none;width:0;height:0;position:fixed;pointer-events:none'
    document.body.appendChild(v)
    bellRingEl = v

    await new Promise((resolve) => {
      if (v.readyState >= 2) {
        resolve()
        return
      }
      v.addEventListener('canplay', () => resolve(), { once: true })
      window.setTimeout(resolve, 500)
    })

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
      // Warmer no longer needed once the real ring is playing.
      silenceEl(bellWarm)
      try {
        bellWarm?.remove()
      } catch {
        /* ignore */
      }
      bellWarm = null

      v.addEventListener('ended', () => {
        silenceEl(v)
        try {
          v.remove()
        } catch {
          /* ignore */
        }
        if (bellRingEl === v) bellRingEl = null
      }, { once: true })
      return true
    }

    silenceEl(v)
    try {
      v.remove()
    } catch {
      /* ignore */
    }
    if (bellRingEl === v) bellRingEl = null
  } catch {
    /* fall through */
  }

  try {
    const fresh = new Audio(BELL_SRC)
    fresh.playsInline = true
    fresh.loop = false
    fresh.volume = 1
    await fresh.play()
    bellPlayed = true
    markAudioUnlocked()
    bellRingEl = fresh
    silenceEl(bellWarm)
    try {
      bellWarm?.remove()
    } catch {
      /* ignore */
    }
    bellWarm = null
    fresh.addEventListener('ended', () => {
      silenceEl(fresh)
      if (bellRingEl === fresh) bellRingEl = null
    }, { once: true })
    return true
  } catch {
    return false
  }
}

export function resetBellForNextVisit() {
  stopBellAudio()
  bellPlayed = false
  bellDue = false
}

export async function playOnce(src, { volume = 1 } = {}) {
  const audio = new Audio(src)
  audio.preload = 'auto'
  audio.playsInline = true
  audio.loop = false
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
