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
      {/* Mount only on hero — plays mp3 as soon as preloader has announced complete. */}
      {introDone ? <HomeAmbientAudio /> : null}
      <DivineCinema />
    </main>
  )
}
