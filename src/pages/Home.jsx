import { useEffect, useRef, useState } from 'react'
import DivineCinema from '../components/DivineCinema'
import TempleIntro from '../components/TempleIntro'
import {
  isAudioUnlocked,
  onAudioUnlocked,
  stopBellAudio,
  unlockAudioFromGesture,
} from '../audio/siteAudio'
import './Home.css'

const BG_AUDIO_SRC = 'https://vz-14f80ac3-42d.b-cdn.net/3a21d632-f976-422c-b91d-000c3278872e/play_720p.mp4'

export default function Home() {
  const [introDone, setIntroDone] = useState(false)
  const bgRef = useRef(null)

  const startHomeSound = async () => {
    const el = bgRef.current
    if (!el) return false
    try {
      el.muted = false
      el.volume = 0.18
      await el.play()
      return true
    } catch {
      return false
    }
  }

  const stopHomeSound = () => {
    const el = bgRef.current
    if (!el) return
    try {
      el.pause()
      el.muted = true
      el.currentTime = 0
    } catch { /* ignore */ }
  }

  // Always mount muted bed on Home (allowed without gesture).
  useEffect(() => {
    const el = bgRef.current
    if (!el) return
    el.muted = true
    el.volume = 0.18
    el.play().catch(() => {})
    return () => {
      stopHomeSound()
      stopBellAudio({ clearDue: true, dropPrime: true })
    }
  }, [])

  // Keep silent during preloader; after intro only stop warmer/clips, keep unlock.
  useEffect(() => {
    if (!introDone) {
      const el = bgRef.current
      if (!el) return
      el.muted = true
      return
    }
    stopBellAudio({ clearDue: true, dropPrime: false })
  }, [introDone])

  // Preloader ends → unmute home bed. Pause when tab hidden / leaving Home.
  useEffect(() => {
    if (!introDone) return
    let stopped = false

    const go = async () => {
      if (stopped || document.visibilityState === 'hidden') return
      const ok = await startHomeSound()
      if (ok || stopped) return
      if (!isAudioUnlocked()) await unlockAudioFromGesture()
      await startHomeSound()
    }

    void go()
    const off = onAudioUnlocked(() => {
      void go()
    })
    const timers = [0, 120, 400, 900, 1800].map((ms) =>
      window.setTimeout(() => {
        void go()
      }, ms),
    )

    const onGesture = () => {
      void unlockAudioFromGesture()
        .then(() => go())
        .then((ok) => {
          if (!ok) return
          window.removeEventListener('pointerdown', onGesture, { capture: true })
          window.removeEventListener('keydown', onGesture, { capture: true })
        })
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        stopHomeSound()
        stopBellAudio({ clearDue: false, dropPrime: false })
        return
      }
      void go()
    }

    window.addEventListener('pointerdown', onGesture, { capture: true })
    window.addEventListener('keydown', onGesture, { capture: true })
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', stopHomeSound)

    return () => {
      stopped = true
      off()
      timers.forEach(clearTimeout)
      window.removeEventListener('pointerdown', onGesture, { capture: true })
      window.removeEventListener('keydown', onGesture, { capture: true })
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', stopHomeSound)
      stopHomeSound()
      stopBellAudio({ clearDue: true, dropPrime: true })
    }
  }, [introDone])

  return (
    <main className="home-page">
      {!introDone && (
        <TempleIntro
          onComplete={() => {
            setIntroDone(true)
          }}
        />
      )}
      <DivineCinema />
      <video
        ref={bgRef}
        src={BG_AUDIO_SRC}
        preload="auto"
        loop
        muted
        playsInline
        autoPlay
        aria-hidden="true"
        style={{ display: 'none', width: 0, height: 0, position: 'absolute', pointerEvents: 'none' }}
      />
    </main>
  )
}
