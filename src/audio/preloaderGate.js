/** Same pattern as myastrosutra: preloader finishes → event → home audio starts. */

export const PRELOADER_EVENT = 'app-preloader-complete'

export function markPreloaderComplete() {
  if (typeof window === 'undefined') return
  window.__preloaderComplete = true
}

export function isPreloaderComplete() {
  return typeof window !== 'undefined' && window.__preloaderComplete === true
}

export function notifyPreloaderComplete() {
  markPreloaderComplete()
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(PRELOADER_EVENT))
}

/** Run fn now if preloader already done, else wait for the event. Returns cleanup. */
export function whenPreloaderReady(fn) {
  if (typeof window === 'undefined') return () => {}
  if (isPreloaderComplete()) {
    fn()
    return () => {}
  }
  const onReady = () => fn()
  window.addEventListener(PRELOADER_EVENT, onReady)
  return () => window.removeEventListener(PRELOADER_EVENT, onReady)
}
