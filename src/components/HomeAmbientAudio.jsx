import { useEffect, useRef } from 'react'
import { whenPreloaderReady } from '../audio/preloaderGate'
import { BG_VOLUME, HOME_BG_AUDIO } from '../audio/homeAmbient'

/**
 * Exact myastrosutra pattern:
 * create Audio on mount → when preloader ready → play()
 * if browser blocks → unlock on next pointerdown/click
 */
export default function HomeAmbientAudio() {
  const audioRef = useRef(null)

  useEffect(() => {
    const audio = new Audio(HOME_BG_AUDIO)
    audio.volume = BG_VOLUME
    audio.loop = true
    audio.preload = 'auto'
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

    return () => {
      removeListener()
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
