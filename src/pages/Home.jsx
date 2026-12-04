import { useState } from 'react'
import DivineCinema from '../components/DivineCinema'
import TempleIntro from '../components/TempleIntro'
import HomeAmbientAudio from '../components/HomeAmbientAudio'
import './Home.css'

export default function Home() {
  const [introDone, setIntroDone] = useState(false)

  return (
    <main className="home-page">
      {/* Ambient mounts during preloader too — needed so domain can unlock on any intro touch. */}
      <HomeAmbientAudio />
      {!introDone && (
        <TempleIntro
          onComplete={() => {
            setIntroDone(true)
          }}
        />
      )}
      <DivineCinema />
    </main>
  )
}
