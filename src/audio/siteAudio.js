/** Shared unlock so preloader bell + home bg can play after one gesture. */

const BELL_SRC = '/audio/bell-sound.mp3?v=15'
/** Truly silent WAV — used for unmuted HTMLMedia unlock without a click blip. */
const SILENT_WAV =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA'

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
let ringInFlight = null
/** True after a real pointer/key gesture unlocked HTML media on this origin. */
let mediaGestureUnlocked = false

export function isAudioUnlocked() {
  return unlocked
}

export function isMediaGestureUnlocked() {
  return mediaGestureUnlocked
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

function makeBellAudio() {
  const a = new Audio(bellSrc())
  a.preload = 'auto'
  a.playsInline = true
  a.setAttribute?.('playsinline', '')
  a.loop = false
  a.muted = false
  a.volume = 1
  try {
    a.load()
  } catch {
    /* ignore */
  }
  return a
}

/** Prefetch as blob — more reliable on CDN/domain than late network play. */
export async function preloadBell() {
  if (bellBlobUrl) return bellBlobUrl
  try {
    const res = await fetch(BELL_SRC, { cache: 'force-cache' })
    if (!res.ok) return BELL_SRC
    const blob = await res.blob()
    bellBlobUrl = URL.createObjectURL(blob)
    if (primedBell && !bellPlayed) {
      try {
        primedBell.src = bellBlobUrl
        primedBell.load()
      } catch {
        /* ignore */
      }
    }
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

function ensurePrimedElement() {
  if (primedBell) return primedBell
  primedBell = makeBellAudio()
  return primedBell
}

/**
 * MUST run synchronously inside pointerdown/touchstart/keydown.
 * Domain browsers block unmuted autoplay until the origin gets a real gesture
 * + HTMLMediaElement play()/load() in that gesture. Localhost is often exempt.
 *
 * Uses a silent WAV (not the bell) so unlock makes no audible click.
 */
export function unlockHtmlMediaFromGesture() {
  mediaGestureUnlocked = true
  markAudioUnlocked()

  // Web Audio resume (async ok as secondary).
  void unlockAudioFromGesture()

  // 1) Silent unmuted media — counts as media engagement / unlocks autoplay.
  try {
    const silent = new Audio(SILENT_WAV)
    silent.muted = false
    silent.volume = 1
    silent.playsInline = true
    void silent.play().then(() => {
      try {
        silent.pause()
      } catch {
        /* ignore */
      }
    }).catch(() => {})
  } catch {
    /* ignore */
  }

  // 2) Unlock the specific bell element (Chrome per-element gesture lock).
  try {
    const el = ensurePrimedElement()
    try {
      el.load()
    } catch {
      /* ignore */
    }
    el.muted = true
    el.volume = 0
    const p = el.play()
    const tidy = () => {
      try {
        el.pause()
        el.currentTime = 0
        el.muted = false
        el.volume = 1
      } catch {
        /* ignore */
      }
    }
    if (p && typeof p.then === 'function') {
      void p.then(tidy).catch(tidy)
    } else {
      tidy()
    }
  } catch {
    /* ignore */
  }

  return true
}

/** @deprecated alias — prefer unlockHtmlMediaFromGesture for domain. */
export function armBellFromGesture() {
  unlockHtmlMediaFromGesture()
  return Promise.resolve(true)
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
  // Silent HTML media unlock — never ring the temple bell on in-page clicks.
  const arm = () => {
    unlockHtmlMediaFromGesture()
  }
  window.addEventListener('pointerdown', arm, { capture: true, passive: true })
  window.addEventListener('touchstart', arm, { capture: true, passive: true })
  window.addEventListener('keydown', arm, { capture: true, passive: true })
}

/** Cancel any pending “ring on next gesture” so home clicks stay silent. */
export function clearBellDue() {
  bellDue = false
}

export function installAudioLifecycleGuards() {
  if (typeof window === 'undefined' || stopInstalled) return
  stopInstalled = true

  const onHide = () => {
    if (document.visibilityState !== 'hidden') return
    stopBellAudio({ clearDue: false, dropPrime: false })
  }
  window.addEventListener('pagehide', () => stopBellAudio({ clearDue: true, dropPrime: true }))
  window.addEventListener('beforeunload', () => stopBellAudio({ clearDue: true, dropPrime: true }))
  document.addEventListener('visibilitychange', onHide)
}

export function ensureBellWarm() {
  if (typeof document === 'undefined') return null
  ensurePrimedElement()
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

function markRingSuccess(el) {
  bellPlayed = true
  bellDue = false
  bellRingEl = el
  primedBell = el
  markAudioUnlocked()
  silenceEl(bellWarm)
  try {
    bellWarm?.remove()
  } catch {
    /* ignore */
  }
  bellWarm = null
  el.addEventListener('ended', () => {
    if (bellRingEl === el) bellRingEl = null
  }, { once: true })
}

async function tryPlayElement(el) {
  el.muted = false
  el.volume = 1
  el.loop = false
  try {
    el.currentTime = 0
  } catch {
    /* ignore */
  }
  await el.play()
  if (!el.paused) {
    markRingSuccess(el)
    return true
  }
  return false
}

async function ringTempleBellOnce() {
  if (bellPlayed) return true
  bellDue = true
  await preloadBell()
  void unlockAudioFromGesture()

  // 1) Gesture-primed element (most reliable after any intro tap).
  if (primedBell) {
    try {
      if (await tryPlayElement(primedBell)) return true
    } catch {
      /* fall through */
    }
  }

  // 2) Fresh Audio (localhost / after domain gesture unlock).
  try {
    const fresh = makeBellAudio()
    if (await tryPlayElement(fresh)) return true
  } catch {
    /* fall through */
  }

  // 3) Muted start → unmute (some mobile browsers).
  try {
    const a = makeBellAudio()
    a.muted = true
    await a.play()
    a.muted = false
    a.volume = 1
    if (a.paused) await a.play()
    if (!a.paused && !a.muted) {
      markRingSuccess(a)
      return true
    }
    silenceEl(a)
  } catch {
    /* ignore */
  }

  return false
}

export async function ringTempleBell() {
  if (bellPlayed) return true
  if (ringInFlight) return ringInFlight
  ringInFlight = ringTempleBellOnce().finally(() => {
    ringInFlight = null
  })
  return ringInFlight
}

export function resetBellForNextVisit() {
  ringInFlight = null
  stopBellAudio({ clearDue: true, dropPrime: true })
  bellPlayed = false
  bellDue = false
  // Keep mediaGestureUnlocked for the session — leaving home shouldn't require
  // another gesture for a later revisit in the same tab after a hard nav.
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
    const a = new Audio(SILENT_WAV)
    a.volume = 1
    await a.play()
    a.pause()
    markAudioUnlocked()
    return true
  } catch {
    return false
  }
}
