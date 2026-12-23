import { useEffect, useState } from 'react'
import { DoloopMark } from './DoloopMark'
import './landing-intro.css'

const SEEN = 'doloop:intro'
const LENGTH = 3600

function shouldPlay() {
  try {
    if (window.location.hash || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
    return !sessionStorage.getItem(SEEN)
  } catch { return false }
}

/** Laptop opens, the DELETUTO mark builds a page, then the camera moves into the screen. Once per visit. */
export function LandingIntro() {
  const [playing, setPlaying] = useState(shouldPlay)
  useEffect(() => {
    if (!playing) return
    try { sessionStorage.setItem(SEEN, '1') } catch { /* private mode: it just plays again */ }
    const done = () => setPlaying(false)
    const timer = window.setTimeout(done, LENGTH)
    const events = ['keydown', 'wheel', 'touchmove'] as const
    events.forEach(name => window.addEventListener(name, done, { passive: true }))
    return () => {
      window.clearTimeout(timer)
      events.forEach(name => window.removeEventListener(name, done))
    }
  }, [playing])
  if (!playing) return null
  return <div className="intro" onClick={() => setPlaying(false)}>
    <div className="intro-laptop" aria-hidden="true">
      <div className="intro-lid">
        <div className="intro-screen">
          <div className="intro-brand"><DoloopMark /><span>DELETUTO</span></div>
          <div className="intro-site"><i /><i /><i /><i /><i /><i /></div>
        </div>
      </div>
      <div className="intro-base" />
    </div>
    <button type="button" className="intro-skip">Skip intro</button>
  </div>
}
