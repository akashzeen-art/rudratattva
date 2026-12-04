import { useEffect } from 'react'
import { whenPreloaderReady } from '../audio/preloaderGate'
import {
  beginPreloaderSoundtrack,
  destroyHomeAmbient,
  playHomeAmbient,
} from '../audio/homeAmbient'

/**
 * myastrosutra pattern:
 * - Start media immediately while preloader is up (their video T())
 * - On preloader-complete → play() again (their HomeAmbientAudio + Qh)
 */
export default function HomeAmbientAudio() {
  useEffect(() => {
    beginPreloaderSoundtrack()

    const remove = whenPreloaderReady(() => {
      void playHomeAmbient()
    })

    return () => {
      remove()
      destroyHomeAmbient()
    }
  }, [])

  return null
}
