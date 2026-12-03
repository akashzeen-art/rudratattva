import { useEffect } from 'react'
import { whenPreloaderReady } from '../audio/preloaderGate'
import {
  destroyHomeAmbient,
  startHomeAmbientLoud,
  stopHomeAmbient,
  warmHomeAmbient,
} from '../audio/homeAmbient'

/**
 * Home-only ambient. Mirrors myastrosutra:
 * warm (muted) on mount → preloader complete → loud by itself.
 */
export default function HomeAmbientAudio() {
  useEffect(() => {
    warmHomeAmbient()

    const removeListener = whenPreloaderReady(() => {
      startHomeAmbientLoud()
    })

    const onVis = () => {
      if (document.visibilityState === 'hidden') {
        stopHomeAmbient()
        return
      }
      warmHomeAmbient()
      startHomeAmbientLoud()
    }
    document.addEventListener('visibilitychange', onVis)

    return () => {
      removeListener()
      document.removeEventListener('visibilitychange', onVis)
      destroyHomeAmbient()
    }
  }, [])

  return null
}
