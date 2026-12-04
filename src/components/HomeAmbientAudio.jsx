import { useEffect, useRef } from 'react'
import { isPreloaderComplete, whenPreloaderReady } from '../audio/preloaderGate'
import { BG_VOLUME, HOME_BG_AUDIO } from '../audio/homeAmbient'

/**
 * Home hero only. Friend pattern:
 * new Audio(mp3) → play when preloader is done → if blocked, unlock on next click.
 */
export default function HomeAmbientAudio() {
  const audioRef = useRef(null)

  useEffect(() => {
    const audio = new Audio(HOME_BG_AUDIO)
    audio.preload = 'auto'
    audio.loop = true
    audio.volume = BG_VOLUME
    audio.muted = false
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
        document.addEventListener('touchstart', unlock, { once: true, capture: true })
      }
    }

    let remove = () => {}
    if (isPreloaderComplete()) {
      void playAmbient()
    } else {
      remove = whenPreloaderReady(() => {
        void playAmbient()
      })
    }

    // Extra kicks in case first play raced with buffering.
    const t1 = window.setTimeout(() => void playAmbient(), 300)
    const t2 = window.setTimeout(() => void playAmbient(), 1200)

    return () => {
      remove()
      clearTimeout(t1)
      clearTimeout(t2)
      const el = audioRef.current
      audioRef.current = null
      if (!el) return
      try {
        el.pause()
        el.src = ''
      } catch {
        /* ignore */
      }
    }
  }, [])

  return null
}
