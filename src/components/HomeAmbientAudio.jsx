import { useEffect } from 'react'
import { startHomeSound } from '../audio/siteSounds'

/** Plays home background after the temple intro finishes. */
export default function HomeAmbientAudio({ active }) {
  useEffect(() => {
    if (!active) return
    startHomeSound()
  }, [active])

  return null
}
