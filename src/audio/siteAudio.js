/** Shared unlock so preloader bell + home bg can play after one gesture. */

const BELL_SRC = '/audio/bell-sound.mp3?v=13'

let unlocked = false
const waiters = new Set()
let sharedCtx = null
let gestureArmed = false
let bellWarm = null
let bellRingEl = null
let primedBell = null
let bellBlobUrl = null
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

export function bellSrc() {
  return bellBlobUrl || BELL_SRC
}

/** Prefetch as blob — more reliable on CDN/domain than late network play. */
export async function preloadBell() {
  if (bellBlobUrl) return bellBlobUrl
  try {
    const res = await fetch(BELL_SRC, { cache: 'force-cache' })
    if (!res.ok) return BELL_SRC
    const blob = await res.blob()
    bellBlobUrl = URL.createObjectURL(blob)
    return bellBlobUrl
  } catch {
    return BELL_SRC
  }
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

/**
 * Must run inside a real user-gesture call stack (pointerdown/touchstart).
 * Primes an HTMLAudioElement so later unmuted play works on production domains.
 */
export async function armBellFromGesture() {
  await unlockAudioFromGesture()
  await preloadBell()
  try {
    if (!primedBell) {
      primedBell = new Audio(bellSrc())
      primedBell.preload = 'auto'
      primedBell.playsInline = true
      primedBell.loop = false
    }
    primedBell.muted = false
    primedBell.volume = 0.001
    primedBell.currentTime = 0
    await primedBell.play()
    primedBell.pause()
    primedBell.currentTime = 0
    primedBell.volume = 1
    markAudioUnlocked()
    return true
  } catch {
    markAudioUnlocked()
    return false
  }
}

/** Hard-stop active ring/warm elements. Keeps primed element + bellDue by default. */
export function stopBellAudio({ clearDue = false, dropPrime = false } = {}) {
  silenceEl(bellWarm)
  silenceEl(bellRingEl)
  try {
    bellWarm?.remove()
  } catch {
    /* ignore */
  }
  try {
    if (bellRingEl && bellRingEl !== primedBell) bellRingEl.remove?.()
  } catch {
    /* ignore */
  }
  bellWarm = null
  bellRingEl = null
  if (clearDue) bellDue = false
  if (dropPrime) {
    silenceEl(primedBell)
    primedBell = null
  }

  try {
    document.querySelectorAll('video, audio').forEach((el) => {
      if (el === primedBell) return
      const src = el.currentSrc || el.src || ''
      if (!src.includes('bell-sound') && !(bellBlobUrl && src === bellBlobUrl)) return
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

export function installGestureAudioUnlock() {
  if (typeof window === 'undefined' || gestureArmed) return
  gestureArmed = true
  const arm = () => {
    void armBellFromGesture().then(() => {
      if (bellDue && !bellPlayed) void ringTempleBell()
    })
  }
  window.addEventListener('pointerdown', arm, { capture: true, passive: true })
  window.addEventListener('touchstart', arm, { capture: true, passive: true })
  window.addEventListener('keydown', arm, { capture: true, passive: true })
}

export function installAudioLifecycleGuards() {
  if (typeof window === 'undefined' || stopInstalled) return
  stopInstalled = true

  const onHide = () => {
    if (document.visibilityState !== 'hidden') return
    // Stop audible clips only — keep prime so return visits in-session can ring.
    stopBellAudio({ clearDue: false, dropPrime: false })
  }
  window.addEventListener('pagehide', () => stopBellAudio({ clearDue: true, dropPrime: true }))
  window.addEventListener('beforeunload', () => stopBellAudio({ clearDue: true, dropPrime: true }))
  document.addEventListener('visibilitychange', onHide)
}

export function ensureBellWarm() {
  if (typeof document === 'undefined') return null
  if (bellWarm && document.body.contains(bellWarm)) return bellWarm

  const v = document.createElement('audio')
  v.src = bellSrc()
  v.preload = 'auto'
  v.muted = true
  v.loop = true
  v.playsInline = true
  v.setAttribute('playsinline', '')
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
  await preloadBell()
  await unlockAudioFromGesture()

  // 1) Reuse gesture-primed element (works on production after any tap).
  if (primedBell) {
    try {
      primedBell.muted = false
      primedBell.volume = 1
      primedBell.loop = false
      primedBell.currentTime = 0
      await primedBell.play()
      bellPlayed = true
      bellRingEl = primedBell
      markAudioUnlocked()
      // Only kill warmer — do NOT pause the playing primed clip.
      silenceEl(bellWarm)
      try {
        bellWarm?.remove()
      } catch {
        /* ignore */
      }
      bellWarm = null
      primedBell.addEventListener('ended', () => {
        if (bellRingEl === primedBell) bellRingEl = null
      }, { once: true })
      return true
    } catch {
      /* fall through */
    }
  }

  // 2) Fresh Audio element (works when domain autoplay allows / after unlock).
  try {
    const fresh = new Audio(bellSrc())
    fresh.playsInline = true
    fresh.loop = false
    fresh.volume = 1
    fresh.muted = false
    await fresh.play()
    bellPlayed = true
    markAudioUnlocked()
    bellRingEl = fresh
    primedBell = fresh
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
    /* fall through */
  }

  // 3) Muted start → unmute (helps some mobile browsers).
  try {
    const a = new Audio(bellSrc())
    a.playsInline = true
    a.loop = false
    a.muted = true
    a.volume = 1
    await a.play()
    a.muted = false
    if (a.paused) await a.play()
    if (!a.paused && !a.muted) {
      bellPlayed = true
      markAudioUnlocked()
      bellRingEl = a
      primedBell = a
      silenceEl(bellWarm)
      try {
        bellWarm?.remove()
      } catch {
        /* ignore */
      }
      bellWarm = null
      return true
    }
    silenceEl(a)
  } catch {
    /* ignore */
  }

  return false
}

export function resetBellForNextVisit() {
  stopBellAudio({ clearDue: true, dropPrime: true })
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
