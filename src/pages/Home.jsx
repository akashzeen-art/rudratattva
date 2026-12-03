import { useState } from 'react'
import DivineCinema from '../components/DivineCinema'
import TempleIntro from '../components/TempleIntro'
import HomeAmbientAudio from '../components/HomeAmbientAudio'
import './Home.css'

export default function Home() {
  const [introDone, setIntroDone] = useState(false)

  return (
    <main className="home-page">
      {!introDone && (
        <TempleIntro
          onComplete={() => {
            setIntroDone(true)
          }}
        />
      )}
      {/* Mounted on Home only — plays after preloader fires app-preloader-complete. */}
      <HomeAmbientAudio />
      <DivineCinema />
    </main>
  )
}
