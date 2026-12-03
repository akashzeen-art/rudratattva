import { useEffect, useRef } from 'react'
import { isPreloaderComplete, whenPreloaderReady } from '../audio/preloaderGate'

/** Home-only ambient bed (Bunny CDN) — audible once the preloader finishes. */
const HOME_BG_AUDIO =
  'https://vz-14f80ac3-42d.b-cdn.net/3a21d632-f976-422c-b91d-000c3278872e/play_720p.mp4'

const BG_VOLUME = 0.18
/** Keeps the element "playing" through the intro so a later volume rise is audible. */
const WARM_VOLUME = 0.001

/**
 * A hidden <video> never starts on Safari/Chrome (display:none + 0×0 box).
 * An <audio> element can play the AAC track inside this mp4.
 * Unmuted play() from the preloader timer is blocked until a user gesture,
 * so the first tap calls play() itself — volume stays near-silent until the intro ends.
 */
export default function HomeAmbientAudio() {
  const audioRef = useRef(null)

  useEffect(() => {
    const audio = document.createElement('audio')
    audio.src = HOME_BG_AUDIO
    audio.preload = 'auto'
    audio.loop = true
    audio.playsInline = true
    audio.setAttribute('playsinline', '')
    audio.muted = false
    audio.volume = WARM_VOLUME
    audio.setAttribute('aria-hidden', 'true')
    audio.style.cssText =
      'position:fixed;width:1px;height:1px;left:0;bottom:0;opacity:0;pointer-events:none'
    document.body.appendChild(audio)
    audioRef.current = audio

    const wantedVolume = () => (isPreloaderComplete() ? BG_VOLUME : WARM_VOLUME)

    const playAmbient = () => {
      const el = audioRef.current
      if (!el) return
      el.muted = false
      el.volume = wantedVolume()
      const pending = el.play()
      if (pending && typeof pending.catch === 'function') pending.catch(() => {})
    }

    // First tap must call play() synchronously. Registered immediately so an
    // intro tap counts — waiting until autoplay rejects is a second click too late.
    const onGesture = () => {
      playAmbient()
    }
    const gestureOpts = { capture: true }
    window.addEventListener('pointerdown', onGesture, gestureOpts)
    window.addEventListener('touchstart', onGesture, gestureOpts)
    window.addEventListener('keydown', onGesture, gestureOpts)

    const removeListener = whenPreloaderReady(() => {
      const el = audioRef.current
      if (!el) return
      el.volume = BG_VOLUME
      el.muted = false
      const pending = el.play()
      if (pending && typeof pending.catch === 'function') pending.catch(() => {})
    })

    const onHide = () => {
      if (document.visibilityState !== 'hidden') return
      const el = audioRef.current
      if (!el) return
      try {
        el.pause()
      } catch {
        /* ignore */
      }
    }
    const onShow = () => {
      if (document.visibilityState !== 'visible') return
      playAmbient()
    }
    document.addEventListener('visibilitychange', onHide)
    document.addEventListener('visibilitychange', onShow)

    return () => {
      removeListener()
      window.removeEventListener('pointerdown', onGesture, gestureOpts)
      window.removeEventListener('touchstart', onGesture, gestureOpts)
      window.removeEventListener('keydown', onGesture, gestureOpts)
      document.removeEventListener('visibilitychange', onHide)
      document.removeEventListener('visibilitychange', onShow)
      const el = audioRef.current
      audioRef.current = null
      if (!el) return
      try {
        el.pause()
        el.removeAttribute('src')
        el.load()
        el.remove()
      } catch {
        /* ignore */
      }
    }
  }, [])

  return null
}
