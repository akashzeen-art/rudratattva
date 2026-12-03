import { useEffect, useRef } from 'react'
import { whenPreloaderReady } from '../audio/preloaderGate'

/** Home-only ambient bed (Bunny CDN) — starts when preloader announces complete. */
const HOME_BG_AUDIO =
  'https://vz-14f80ac3-42d.b-cdn.net/3a21d632-f976-422c-b91d-000c3278872e/play_720p.mp4'

const BG_VOLUME = 0.18

/**
 * Mirrors myastrosutra HomeAmbientAudio:
 * preloader done → play; if browser blocks → unlock on next pointerdown/click.
 */
export default function HomeAmbientAudio() {
  const audioRef = useRef(null)

  useEffect(() => {
    const audio = document.createElement('video')
    audio.src = HOME_BG_AUDIO
    audio.preload = 'auto'
    audio.loop = true
    audio.playsInline = true
    audio.setAttribute('playsinline', '')
    audio.muted = false
    audio.volume = BG_VOLUME
    audio.setAttribute('aria-hidden', 'true')
    audio.style.cssText =
      'display:none;width:0;height:0;position:fixed;pointer-events:none'
    document.body.appendChild(audio)
    audioRef.current = audio

    const playAmbient = async () => {
      const el = audioRef.current
      if (!el) return
      el.muted = false
      el.volume = BG_VOLUME
      try {
        await el.play()
      } catch {
        const unlock = () => {
          el.muted = false
          el.volume = BG_VOLUME
          el.play().catch(() => {})
        }
        document.addEventListener('pointerdown', unlock, { once: true, capture: true })
        document.addEventListener('click', unlock, { once: true, capture: true })
      }
    }

    const removeListener = whenPreloaderReady(() => {
      void playAmbient()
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
      void playAmbient()
    }
    document.addEventListener('visibilitychange', onHide)
    document.addEventListener('visibilitychange', onShow)

    return () => {
      removeListener()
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
