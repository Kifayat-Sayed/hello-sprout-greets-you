import { useEffect, useRef } from 'react'
import { useValley } from '../store'
import { live } from '../store'
import { setAmbience } from '../audio/ambience'

const STORY_MODE = new URLSearchParams(window.location.search).get('story') === '1'

const Icon = {
  soundOn: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" /><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" /></svg>,
  soundOff: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" /><path d="M17 9.5l5 5M22 9.5l-5 5" fill="none" /></svg>,
  full: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" /></svg>,
}

export default function Overlay() {
  const { started, scrolled, focus, sound, set } = useValley()
  const rabbitGuideRef = useRef(null)
  const rabbitGuideArrowRef = useRef(null)
  const toggleSound = () => { setAmbience(!sound); set({ sound: !sound }) }
  const toggleFull = () => {
    if (!document.fullscreenEnabled) return
    try {
      const request = document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen?.()
      void request?.catch(() => undefined)
    } catch {
      // Fullscreen is optional; the Garden remains usable if the browser declines.
    }
  }

  useEffect(() => {
    if (!STORY_MODE) return
    let frame = 0
    let active = true
    const updateGuide = () => {
      const guide = live.rabbitGuide
      if (rabbitGuideRef.current) {
        rabbitGuideRef.current.style.opacity = guide.active ? String(guide.opacity) : '0'
      }
      if (rabbitGuideArrowRef.current) {
        rabbitGuideArrowRef.current.style.transform = `rotate(${guide.angle}rad)`
      }
      if (active) frame = window.requestAnimationFrame(updateGuide)
    }

    frame = window.requestAnimationFrame(updateGuide)
    return () => {
      active = false
      window.cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    const onEscape = (event) => {
      if (event.key !== 'Escape') return
      if (STORY_MODE && window.parent !== window) {
        window.parent.postMessage({ type: 'story:fullscreen-exit' }, window.location.origin)
      } else if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => undefined)
      }
    }

    window.addEventListener('keydown', onEscape)
    return () => window.removeEventListener('keydown', onEscape)
  }, [])

  return (
    <div className={STORY_MODE ? 'ui story-ui' : 'ui'}>
      <header className="bar">
        <span className="brand">Where flowers dream<small>Step into a world that blooms with life</small></span>
        <nav>
          {!STORY_MODE && (
            <button className="pill" onClick={toggleSound} aria-pressed={sound} title="Nature sounds">
              {sound ? Icon.soundOn : Icon.soundOff}<span>{sound ? 'Sound on' : 'Sound off'}</span>
            </button>
          )}
          {!STORY_MODE && (
            <button className="pill icon" onClick={toggleFull} aria-label="Fullscreen" title="Fullscreen">{Icon.full}</button>
          )}
        </nav>
      </header>

      <div className={`scroll-hint ${started && scrolled < 0.02 && !focus ? 'on' : ''}`}>
        <span className="track"><span className="dot" /></span>
        <span>Scroll to wander · tap a flower</span>
      </div>

      {STORY_MODE && (
        <div className="rabbit-guide" ref={rabbitGuideRef} aria-hidden="true">
          <span className="rabbit-guide-arrow" ref={rabbitGuideArrowRef}>
            <svg viewBox="0 0 32 32" focusable="false">
              <path d="M16 3.5 22 17l-6-3.1L10 17 16 3.5Z" />
              <path d="M16 13.9v14.6" />
            </svg>
          </span>
          <span className="rabbit-guide-label">Find the rabbit</span>
        </div>
      )}

      <div className="journey" aria-hidden="true"><span style={{ transform: `scaleY(${scrolled})` }} /></div>

      <div className={`focus-card ${focus ? 'on' : ''}`}>
        {focus && (
          <>
            <strong>{focus.name}</strong>
            <em>{focus.latin}</em>
            <button className="pill" onClick={() => set({ focus: null })}>Return to the path</button>
          </>
        )}
      </div>
    </div>
  )
}
