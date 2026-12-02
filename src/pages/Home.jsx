import { useEffect, useRef, useState } from 'react'
import DivineCinema from '../components/DivineCinema'
import TempleIntro from '../components/TempleIntro'
import './Home.css'

const BG_AUDIO_SRC = 'https://vz-14f80ac3-42d.b-cdn.net/0152fd99-3a6a-4b91-89ec-42c79ee4cfc2/play_720p.mp4'

export default function Home() {
  const [introDone, setIntroDone] = useState(false)
  const bgRef = useRef(null)

  useEffect(() => {
    if (!introDone) return
    const el = bgRef.current
    if (!el) return

    el.volume = 0.45
    el.muted = false
    const play = el.play()
    if (play?.catch) {
      play.catch(() => {
        const unlock = () => {
          el.muted = false
          el.play().catch(() => {})
          window.removeEventListener('pointerdown', unlock)
        }
        window.addEventListener('pointerdown', unlock, { once: true })
      })
    }

    return () => {
      try {
        el.pause()
        el.currentTime = 0
      } catch { /* ignore */ }
    }
  }, [introDone])

  return (
    <main className="home-page">
      {!introDone && <TempleIntro onComplete={() => setIntroDone(true)} />}
      <DivineCinema />
      <video
        ref={bgRef}
        src={BG_AUDIO_SRC}
        preload="auto"
        loop
        playsInline
        aria-hidden="true"
        style={{ display: 'none', width: 0, height: 0, position: 'absolute', pointerEvents: 'none' }}
      />
    </main>
  )
}
