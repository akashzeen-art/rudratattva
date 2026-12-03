import { useEffect, useRef, useState } from 'react'
import DivineCinema from '../components/DivineCinema'
import TempleIntro from '../components/TempleIntro'
import {
  onAudioUnlocked,
  stopBellAudio,
  unlockHtmlMediaFromGesture,
} from '../audio/siteAudio'
import './Home.css'

/** Home-page only ambient bed (Bunny CDN). */
const HOME_BG_AUDIO =
  'https://vz-14f80ac3-42d.b-cdn.net/3a21d632-f976-422c-b91d-000c3278872e/play_720p.mp4'

const BG_VOLUME = 0.18

export default function Home() {
  const [introDone, setIntroDone] = useState(false)
  const bgRef = useRef(null)
  const playingRef = useRef(false)

  const isBgAudible = () => {
    const el = bgRef.current
    return Boolean(el && !el.paused && !el.muted && el.volume > 0)
  }

  /**
   * Unmute + play. When called from a gesture handler, do NOT await anything
   * before el.play() — domain Chrome drops the gesture token after await.
   */
  const startHomeSound = async () => {
    const el = bgRef.current
    if (!el) return false
    if (isBgAudible()) {
      playingRef.current = true
      return true
    }
    try {
      if (!el.src.includes('3a21d632-f976-422c-b91d-000c3278872e')) {
        el.src = HOME_BG_AUDIO
      }
      el.loop = true
      el.muted = false
      el.volume = BG_VOLUME
      await el.play()
      const ok = !el.paused && !el.muted
      playingRef.current = ok
      return ok
    } catch {
      playingRef.current = false
      return false
    }
  }

  /** Sync path for pointerdown — keeps user-gesture token. */
  const startHomeSoundFromGesture = () => {
    const el = bgRef.current
    if (!el) return false
    if (isBgAudible()) {
      playingRef.current = true
      return true
    }
    try {
      unlockHtmlMediaFromGesture()
      el.loop = true
      el.muted = false
      el.volume = BG_VOLUME
      const p = el.play()
      if (p && typeof p.then === 'function') {
        void p.then(() => {
          playingRef.current = !el.paused && !el.muted
        }).catch(() => {
          playingRef.current = false
        })
      } else {
        playingRef.current = !el.paused && !el.muted
      }
      return true
    } catch {
      playingRef.current = false
      return false
    }
  }

  const stopHomeSound = () => {
    const el = bgRef.current
    playingRef.current = false
    if (!el) return
    try {
      el.pause()
      el.muted = true
      el.currentTime = 0
    } catch {
      /* ignore */
    }
  }

  // Mount muted bed while on Home (autoplay-safe). Cleanup stops it on leave.
  useEffect(() => {
    const el = bgRef.current
    if (!el) return undefined
    el.src = HOME_BG_AUDIO
    el.muted = true
    el.volume = BG_VOLUME
    el.loop = true
    el.play().catch(() => {})
    return () => {
      stopHomeSound()
      stopBellAudio({ clearDue: true, dropPrime: true })
    }
  }, [])

  // Stay muted through preloader; clear any leftover bell when intro ends.
  useEffect(() => {
    if (!introDone) {
      const el = bgRef.current
      if (el) el.muted = true
      return
    }
    stopBellAudio({ clearDue: true, dropPrime: false })
  }, [introDone])

  // After intro: unmute home bed. Domain needs a gesture if autoplay blocked.
  useEffect(() => {
    if (!introDone) return undefined
    let stopped = false
    let gestureBound = false

    const detachGesture = () => {
      if (!gestureBound) return
      gestureBound = false
      window.removeEventListener('pointerdown', onGesture, true)
      window.removeEventListener('touchstart', onGesture, true)
      window.removeEventListener('keydown', onGesture, true)
    }

    const go = async () => {
      if (stopped || document.visibilityState === 'hidden') return false
      if (playingRef.current && isBgAudible()) {
        detachGesture()
        return true
      }
      const ok = await startHomeSound()
      if (ok) detachGesture()
      return ok
    }

    void go()
    const off = onAudioUnlocked(() => {
      void go()
    })
    const timers = [0, 150, 400, 900, 1800, 3200].map((ms) =>
      window.setTimeout(() => {
        void go()
      }, ms),
    )

    function onGesture() {
      if (stopped) return
      if (playingRef.current && isBgAudible()) {
        detachGesture()
        return
      }
      // No await before play — required for production domains.
      startHomeSoundFromGesture()
      window.setTimeout(() => {
        if (isBgAudible()) detachGesture()
      }, 0)
    }

    gestureBound = true
    window.addEventListener('pointerdown', onGesture, true)
    window.addEventListener('touchstart', onGesture, true)
    window.addEventListener('keydown', onGesture, true)

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        stopHomeSound()
        return
      }
      void go()
    }

    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', stopHomeSound)

    return () => {
      stopped = true
      off()
      timers.forEach(clearTimeout)
      detachGesture()
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', stopHomeSound)
      stopHomeSound()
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
        src={HOME_BG_AUDIO}
        preload="auto"
        loop
        muted
        playsInline
        autoPlay
        crossOrigin="anonymous"
        aria-hidden="true"
        style={{
          display: 'none',
          width: 0,
          height: 0,
          position: 'absolute',
          pointerEvents: 'none',
        }}
      />
    </main>
  )
}
