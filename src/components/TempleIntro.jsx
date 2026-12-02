import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import './TempleIntro.css'

const PARTICLES = Array.from({ length: 22 }, (_, i) => i)
const MANTRAS = ['ॐ', 'श्री', 'ॐ नमः शिवाय', 'ॐ', 'श्री']
const BELL_SRC = '/audio/bell-sound.mp3'
/** Keep component mounted after overlay fades so the ring can finish. */
const BELL_TAIL_MS = 3200

export default function TempleIntro({ onComplete }) {
  const overlayRef = useRef(null)
  const doorLRef = useRef(null)
  const doorRRef = useRef(null)
  const logoRef = useRef(null)
  const taglineRef = useRef(null)
  const raysRef = useRef(null)
  const skipRef = useRef(null)
  const progressRef = useRef(null)
  const mantrasRef = useRef(null)
  const particlesRef = useRef(null)
  const dividerRef = useRef(null)
  const glowRef = useRef(null)
  const shubhRef = useRef(null)
  const bellRef = useRef(null)
  const tlRef = useRef(null)
  const audioUnlockedRef = useRef(false)
  const bellDueRef = useRef(false)
  const finishedRef = useRef(false)
  const visibleRef = useRef(true)
  const playBellRef = useRef(async () => false)
  const unlockRef = useRef(async () => {})
  const [visible, setVisible] = useState(true)
  visibleRef.current = visible

  const stopBell = () => {
    const bell = bellRef.current
    if (!bell) return
    try {
      bell.pause()
      bell.currentTime = 0
    } catch {
      /* ignore */
    }
  }

  const playBell = async () => {
    const bell = bellRef.current
    if (!bell) return false
    bellDueRef.current = true
    try {
      bell.muted = false
      bell.volume = 1
      if (bell.readyState < 2) {
        try {
          bell.load()
        } catch {
          /* ignore */
        }
      }
      bell.currentTime = 0
      await bell.play()
      bellDueRef.current = false
      audioUnlockedRef.current = true
      return true
    } catch {
      // Autoplay policy: unmuted sound needs a user gesture. Keep due until unlock.
      return false
    }
  }
  playBellRef.current = playBell

  const unlockAudioFromGesture = async () => {
    const bell = bellRef.current
    if (!bell) return

    // Resume AudioContext when present (helps Chrome/Safari after gesture).
    try {
      const AC = window.AudioContext || window.webkitAudioContext
      if (AC) {
        const ctx = new AC()
        if (ctx.state === 'suspended') await ctx.resume()
        const buf = ctx.createBuffer(1, 1, 22050)
        const src = ctx.createBufferSource()
        src.buffer = buf
        src.connect(ctx.destination)
        src.start(0)
      }
    } catch {
      /* ignore */
    }

    audioUnlockedRef.current = true

    if (bellDueRef.current) {
      await playBellRef.current()
      return
    }

    // Prime so the scheduled door-bell can play without another gesture.
    try {
      bell.muted = true
      await bell.play()
      bell.pause()
      bell.currentTime = 0
      bell.muted = false
    } catch {
      /* ignore */
    }
  }
  unlockRef.current = unlockAudioFromGesture

  // Own the Audio element for the whole TempleIntro lifetime (not tied to `visible`).
  useEffect(() => {
    const bell = new Audio()
    bell.preload = 'auto'
    // Cache-bust so a previously broken SPA HTML response for /audio/* is not reused.
    bell.src = `${BELL_SRC}?v=2`
    bell.playsInline = true
    bell.muted = false
    bell.volume = 1
    bellRef.current = bell
    try {
      bell.load()
    } catch {
      /* ignore */
    }

    // Warm muted autoplay (allowed) so the later unmuted ring is more likely after a gesture.
    const warm = async () => {
      try {
        bell.muted = true
        await bell.play()
        bell.pause()
        bell.currentTime = 0
        bell.muted = false
      } catch {
        try {
          bell.muted = false
        } catch {
          /* ignore */
        }
      }
    }
    void warm()

    const onGesture = () => {
      void unlockRef.current()
    }
    window.addEventListener('pointerdown', onGesture, { capture: true })
    window.addEventListener('keydown', onGesture, { capture: true })
    window.addEventListener('touchstart', onGesture, { capture: true })

    return () => {
      window.removeEventListener('pointerdown', onGesture, { capture: true })
      window.removeEventListener('keydown', onGesture, { capture: true })
      window.removeEventListener('touchstart', onGesture, { capture: true })
      try {
        bell.pause()
        bell.currentTime = 0
      } catch {
        /* ignore */
      }
      bellRef.current = null
    }
  }, [])

  const finish = () => {
    if (finishedRef.current) return
    finishedRef.current = true
    setVisible(false)
    // Let the ring finish; only then tell Home to unmount this component.
    window.setTimeout(() => {
      onComplete?.()
    }, BELL_TAIL_MS)
  }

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
      .to(skipRef.current, { opacity: 1, duration: 0.3 }, 0.4)
      .to(progressRef.current, { scaleX: 1, duration: 5, ease: 'none' }, 0)

      .call(() => {
        void playBellRef.current()
      }, null, 2)
      .to(doorLRef.current, { rotateY: -108, duration: 0.9, ease: 'power2.inOut' }, 2)
      .to(doorRRef.current, { rotateY: 108, duration: 0.9, ease: 'power2.inOut' }, 2)
      .to(shubhRef.current, { opacity: 1, duration: 0.6, ease: 'power2.out' }, 2.2)

      .fromTo(
        logoRef.current,
        { opacity: 0, y: 40, filter: 'blur(10px)' },
        { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.7, ease: 'power3.out' },
        2.6,
      )

      .to(dividerRef.current, { opacity: 1, duration: 0.35 }, 3.1)

      .fromTo(
        taglineRef.current,
        { opacity: 0, y: 14, letterSpacing: '0.6em' },
        { opacity: 1, y: 0, letterSpacing: '0.3em', duration: 0.5 },
        3.3,
      )

      .to(mantrasRef.current, { opacity: 1, duration: 0.4 }, 3.6)
      .to({}, { duration: 1.0 }, 3.8)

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
        4.8,
      )

      .to(overlayRef.current, { opacity: 0, duration: 0.4, ease: 'power2.in' }, 5.1)
      .call(finish)

    return () => {
      tl.kill()
      // Do not stopBell here — finish / unmount owns the audio tail.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible])

  const skip = (event) => {
    event?.stopPropagation?.()
    tlRef.current?.kill()
    void (async () => {
      bellDueRef.current = true
      await unlockRef.current()
      await playBellRef.current()
    })()
    gsap.to(overlayRef.current, {
      opacity: 0,
      duration: 0.35,
      ease: 'power2.in',
      onComplete: finish,
    })
  }

  if (!visible) return null

  return (
    <div
      ref={overlayRef}
      className="ti-overlay"
      aria-label="Intro"
      role="presentation"
      onPointerDown={() => {
        void unlockRef.current()
      }}
      onTouchStart={() => {
        void unlockRef.current()
      }}
      onKeyDown={() => {
        void unlockRef.current()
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
