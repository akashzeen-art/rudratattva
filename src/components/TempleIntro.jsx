import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { primeHomeAmbientFromGesture, startHomeAmbientLoud } from '../audio/homeAmbient'
import { notifyPreloaderComplete } from '../audio/preloaderGate'
import {
  clearBellDue,
  installGestureAudioUnlock,
  kickBellFromGesture,
  preloadBell,
  resetBellForNextVisit,
  ringTempleBell,
  stopBellAudio,
  unlockHtmlMediaFromGesture,
} from '../audio/siteAudio'
import './TempleIntro.css'

const PARTICLES = Array.from({ length: 22 }, (_, i) => i)
const MANTRAS = ['ॐ', 'श्री', 'ॐ नमः शिवाय', 'ॐ', 'श्री']
const BELL_AT_MS = 3900
const BELL_TAIL_MS = 2800

export default function TempleIntro({ onComplete }) {
  const overlayRef = useRef(null)
  const doorLRef = useRef(null)
  const doorRRef = useRef(null)
  const logoRef = useRef(null)
  const taglineRef = useRef(null)
  const raysRef = useRef(null)
  const skipRef = useRef(null)
  const tapRef = useRef(null)
  const progressRef = useRef(null)
  const mantrasRef = useRef(null)
  const particlesRef = useRef(null)
  const dividerRef = useRef(null)
  const glowRef = useRef(null)
  const shubhRef = useRef(null)
  const tlRef = useRef(null)
  const finishedRef = useRef(false)
  const bellOkRef = useRef(false)
  const retryRef = useRef(null)
  const startedAtRef = useRef(0)
  const [visible, setVisible] = useState(true)
  const [soundOn, setSoundOn] = useState(false)

  const playBell = async () => {
    if (bellOkRef.current || finishedRef.current) return true
    const ok = await ringTempleBell()
    if (ok) {
      bellOkRef.current = true
      if (retryRef.current) {
        clearInterval(retryRef.current)
        retryRef.current = null
      }
    }
    return ok
  }

  const startRetries = () => {
    if (retryRef.current || bellOkRef.current || finishedRef.current) return
    let n = 0
    retryRef.current = window.setInterval(() => {
      n += 1
      void playBell().then((ok) => {
        if (ok || n >= 50 || finishedRef.current) {
          clearInterval(retryRef.current)
          retryRef.current = null
        }
      })
    }, 120)
  }

  const finish = ({ waitForBell = true } = {}) => {
    if (finishedRef.current) return
    finishedRef.current = true
    if (retryRef.current) {
      clearInterval(retryRef.current)
      retryRef.current = null
    }
    // Preloader ending → hero ambient loud NOW (don't wait for bell tail).
    notifyPreloaderComplete()
    startHomeAmbientLoud()
    window.setTimeout(() => startHomeAmbientLoud(), 120)
    window.setTimeout(() => startHomeAmbientLoud(), 400)

    const delay = waitForBell && bellOkRef.current ? BELL_TAIL_MS : 0
    window.setTimeout(() => {
      clearBellDue()
      stopBellAudio({ clearDue: true, dropPrime: false })
      // One more kick after overlay unmounts into the hero.
      startHomeAmbientLoud()
      setVisible(false)
      onComplete?.()
      window.setTimeout(() => startHomeAmbientLoud(), 200)
    }, delay)
  }

  useEffect(() => {
    // Fresh intro visit — ambient must wait for this run's notifyPreloaderComplete.
    if (typeof window !== 'undefined') window.__preloaderComplete = false
    installGestureAudioUnlock()
    resetBellForNextVisit()
    startedAtRef.current = performance.now()
    void preloadBell()
  }, [])

  // Single scheduled ring at 3.9s (no GSAP duplicate — that raced).
  useEffect(() => {
    if (!visible) return undefined
    const timer = window.setTimeout(() => {
      void playBell().then((ok) => {
        if (!ok) startRetries()
      })
    }, BELL_AT_MS)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  useEffect(() => {
    if (!visible) return

    gsap.set([doorLRef.current, doorRRef.current], { rotateY: 0 })
    gsap.set(
      [
        logoRef.current,
        taglineRef.current,
        raysRef.current,
        mantrasRef.current,
        dividerRef.current,
        glowRef.current,
        shubhRef.current,
      ],
      { opacity: 0 },
    )
    gsap.set(skipRef.current, { opacity: 0 })
    gsap.set(tapRef.current, { opacity: 0 })
    gsap.set(progressRef.current, { scaleX: 0, transformOrigin: 'left center' })

    const tl = gsap.timeline({ defaults: { ease: 'power3.inOut' } })
    tlRef.current = tl

    tl.to(glowRef.current, { opacity: 1, duration: 0.6, ease: 'power2.out' }, 0)
      .to(raysRef.current, { opacity: 1, duration: 0.8 }, 0.1)
      .to(particlesRef.current?.querySelectorAll('.ti-particle') ?? [], {
        opacity: 0.7,
        y: '-30vh',
        stagger: 0.05,
        duration: 3,
        ease: 'none',
        repeat: -1,
        repeatRefresh: true,
      }, 0.2)
      .to(skipRef.current, { opacity: 1, duration: 0.3 }, 0.35)
      .to(tapRef.current, { opacity: 1, duration: 0.35 }, 0.45)
      .to(progressRef.current, { scaleX: 1, duration: 5.4, ease: 'none' }, 0)

      .to(doorLRef.current, { rotateY: -108, duration: 0.9, ease: 'power2.inOut' }, 3.0)
      .to(doorRRef.current, { rotateY: 108, duration: 0.9, ease: 'power2.inOut' }, 3.0)
      .to(shubhRef.current, { opacity: 1, duration: 0.6, ease: 'power2.out' }, 3.2)
      .fromTo(
        logoRef.current,
        { opacity: 0, y: 40, filter: 'blur(10px)' },
        { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.7, ease: 'power3.out' },
        3.4,
      )
      .to(dividerRef.current, { opacity: 1, duration: 0.35 }, 3.7)
      .fromTo(
        taglineRef.current,
        { opacity: 0, y: 14, letterSpacing: '0.6em' },
        { opacity: 1, y: 0, letterSpacing: '0.3em', duration: 0.5 },
        4.1,
      )
      .to(mantrasRef.current, { opacity: 1, duration: 0.4 }, 4.3)
      .to(
        [
          logoRef.current,
          taglineRef.current,
          dividerRef.current,
          mantrasRef.current,
          raysRef.current,
          glowRef.current,
          shubhRef.current,
        ],
        { opacity: 0, y: -10, duration: 0.35, stagger: 0.04 },
        5.4,
      )
      .to(overlayRef.current, { opacity: 0, duration: 0.35, ease: 'power2.in' }, 5.7)
      .call(() => finish({ waitForBell: true }))

    return () => {
      tl.kill()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  const enableSound = (event) => {
    event?.stopPropagation?.()
    event?.preventDefault?.()
    // Sync unlock inside the tap — required so hero ambient autoplays after intro.
    unlockHtmlMediaFromGesture()
    primeHomeAmbientFromGesture()
    setSoundOn(true)
    const elapsed = performance.now() - startedAtRef.current
    if (!bellOkRef.current && elapsed >= BELL_AT_MS) {
      kickBellFromGesture()
      void playBell()
    }
  }

  const skip = (event) => {
    event?.stopPropagation?.()
    event?.preventDefault?.()
    tlRef.current?.kill()
    unlockHtmlMediaFromGesture()
    primeHomeAmbientFromGesture()
    setSoundOn(true)
    gsap.to(overlayRef.current, {
      opacity: 0,
      duration: 0.2,
      ease: 'power2.in',
      onComplete: () => finish({ waitForBell: false }),
    })
  }

  if (!visible) return null

  return (
    <div
      ref={overlayRef}
      className="ti-overlay"
      aria-label="Intro"
      role="presentation"
      onPointerDown={(e) => {
        // Any tap on the preloader unlocks sound for the hero bed.
        if (e.target.closest?.('.ti-skip')) return
        enableSound(e)
      }}
    >
      <div ref={glowRef} className="ti-glow" aria-hidden="true" />

      <div ref={raysRef} className="ti-rays" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => (
          <div key={i} className="ti-ray" style={{ '--ri': i }} />
        ))}
      </div>

      <div ref={particlesRef} className="ti-particles" aria-hidden="true">
        {PARTICLES.map((i) => (
          <div key={i} className="ti-particle" style={{ '--pi': i }} />
        ))}
      </div>

      <div ref={mantrasRef} className="ti-mantras" aria-hidden="true">
        {MANTRAS.map((m, i) => (
          <span key={i} className="ti-mantra" style={{ '--mi': i }}>
            {m}
          </span>
        ))}
      </div>

      <div ref={logoRef} className="ti-logo">
        <img src="/images/gems-and-jewels-logo.png" alt="Rudra Centre" />
      </div>

      <div ref={dividerRef} className="ti-divider" aria-hidden="true">
        <span className="ti-divider-line" />
        <span className="ti-divider-diamond" />
        <span className="ti-divider-line" />
      </div>

      <div ref={taglineRef} className="ti-tagline">
        <p>Sacred Treasures · Divine Energy</p>
      </div>

      <div ref={shubhRef} className="ti-shubh-labh" aria-hidden="true">
        <span className="ti-shubh">शुभ</span>
        <span className="ti-labh">लाभ</span>
      </div>

      <div className="ti-arch-wrap" aria-hidden="true">
        <div className="ti-arch-border" />
        <div className="ti-arch-inner-border" />
        <div className="ti-arch-top-gem" />
        <div className="ti-doors">
          <div ref={doorLRef} className="ti-door ti-door-l">
            <div className="ti-door-panel">
              <div className="ti-door-frame" />
              <div className="ti-door-carving ti-carving-om" />
              <div className="ti-door-carving ti-carving-lotus" />
              <div className="ti-door-carving ti-carving-bottom" />
              <div className="ti-door-strip" />
              <div className="ti-door-knob" />
            </div>
          </div>
          <div ref={doorRRef} className="ti-door ti-door-r">
            <div className="ti-door-panel">
              <div className="ti-door-frame" />
              <div className="ti-door-carving ti-carving-om" />
              <div className="ti-door-carving ti-carving-lotus" />
              <div className="ti-door-carving ti-carving-bottom" />
              <div className="ti-door-strip" />
              <div className="ti-door-knob" />
            </div>
          </div>
        </div>
        <div className="ti-floor">
          <div className="ti-floor-grid" />
          <div className="ti-floor-reflection" />
        </div>
      </div>

      <div className="ti-pillar ti-pillar-l" aria-hidden="true">
        <div className="ti-pillar-cap" />
        <div className="ti-pillar-body">
          <div className="ti-pillar-groove" />
          <div className="ti-pillar-groove" />
          <div className="ti-pillar-groove" />
        </div>
        <div className="ti-pillar-base" />
      </div>
      <div className="ti-pillar ti-pillar-r" aria-hidden="true">
        <div className="ti-pillar-cap" />
        <div className="ti-pillar-body">
          <div className="ti-pillar-groove" />
          <div className="ti-pillar-groove" />
          <div className="ti-pillar-groove" />
        </div>
        <div className="ti-pillar-base" />
      </div>

      <div className="ti-progress-track" aria-hidden="true">
        <div ref={progressRef} className="ti-progress-bar" />
      </div>

      <button
        ref={tapRef}
        type="button"
        className={`ti-enter${soundOn ? ' is-on' : ''}`}
        onClick={enableSound}
        aria-label={soundOn ? 'Sound enabled' : 'Tap for sound (optional)'}
      >
        {soundOn ? 'Sound on' : 'Tap for sound'}
      </button>

      <button
        ref={skipRef}
        type="button"
        className="ti-skip"
        onClick={skip}
        aria-label="Skip intro"
      >
        Skip <span>→</span>
      </button>
    </div>
  )
}
