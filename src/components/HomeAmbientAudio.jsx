import { useEffect } from 'react'
import { whenPreloaderReady } from '../audio/preloaderGate'
import {
  releaseHomeAmbient,
  startHomeAmbientLoud,
  warmHomeAmbient,
} from '../audio/homeAmbient'

/**
 * Mounted for the whole Home visit (including preloader).
 * Muted/near-silent warm during intro → loud right after preloader completes.
 */
export default function HomeAmbientAudio() {
  useEffect(() => {
    warmHomeAmbient()

    const remove = whenPreloaderReady(() => {
      startHomeAmbientLoud()
      window.setTimeout(() => startHomeAmbientLoud(), 200)
      window.setTimeout(() => startHomeAmbientLoud(), 800)
    })

    return () => {
      remove()
      releaseHomeAmbient()
    }
  }, [])

  return null
}
