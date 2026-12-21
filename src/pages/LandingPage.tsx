import { useEffect, useLayoutEffect, useRef } from 'react'
import { ArrowDown, ArrowRight, Check, Compass, Flag, Layers3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { parabolicSectionOffset } from '../lib/parabolicScroll'
import './landing.css'

const steps = [
  { title: 'Find a starting point', text: 'Choose a skill and answer five short questions. Get one project at a level you can start with.', icon: Compass },
  { title: 'Build one small step at a time', text: 'Follow a clear brief. When you get stuck, reveal a hint rather than copying a finished answer.', icon: Layers3 },
  { title: 'Show what changed', text: 'Submit proof, review the rubric and revise. Keep the finished project in your portfolio.', icon: Flag },
]

const paths = ['Web development', 'Data and spreadsheets', 'Communication', 'Design and storytelling', 'Applied AI']

export default function LandingPage() {
  const landing = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { document.dispatchEvent(new Event('doloop:landing-ready')) }, [])
  useEffect(() => {
    const root = landing.current
    if (!root || !window.matchMedia) return
    const sections = Array.from(root.querySelectorAll<HTMLElement>('.land-reveal'))
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    const update = () => {
      frame = 0
      if (motion.matches) {
        sections.forEach(section => {
          section.style.removeProperty('--land-x')
          section.style.removeProperty('--land-y')
          section.style.removeProperty('--land-pitch')
        })
        return
      }
      const height = window.innerHeight
      const compact = window.innerWidth <= 760
      // Measure the section wrapper, never the child being translated.
      const offsets = sections.map((section, index) => {
        const top = section.getBoundingClientRect().top
        return parabolicSectionOffset(top, height, index % 2 === 0 ? -1 : 1, compact, top + window.scrollY)
      })
      sections.forEach((section, index) => {
        section.style.setProperty('--land-x', offsets[index].x.toFixed(2) + 'px')
        section.style.setProperty('--land-y', offsets[index].y.toFixed(2) + 'px')
        section.style.setProperty('--land-pitch', Math.min(compact ? 2 : 4, offsets[index].y / 12).toFixed(2) + 'deg')
      })
    }
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(update) }
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    motion.addEventListener?.('change', schedule)
    schedule()
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      motion.removeEventListener?.('change', schedule)
    }
  }, [])
  return <div className="land-root" ref={landing}>
    <a className="land-skip" href="#main-content">Skip to content</a>
    <header className="land-header">
      <Link className="land-wordmark" to="/" aria-label="DOLOOP home"><span aria-hidden>◈</span> DOLOOP</Link>
      <nav aria-label="Site navigation">
        <a className="land-link" href="#how-it-works">How it works</a>
        <Link className="land-outline" to="/account?mode=signup">Sign up</Link>
      </nav>
    </header>
    <main id="main-content" tabIndex={-1}>
      <section className="land-hero" aria-labelledby="land-heading">
        <div className="land-studio" aria-hidden="true"><i /><i /><i /></div>
        <div className="land-hero-copy">
          <p className="land-kicker">PRACTICAL LEARNING</p>
          <h1 id="land-heading">You watched the tutorial.<br /><em>Now build it yourself.</em></h1>
          <p className="land-intro">DOLOOP helps you turn what you learned into something you can show. Pick a skill, build a real project in small steps, and keep proof of how you improved.</p>
          <div className="land-actions">
            <Link className="land-button" to="/account">Get Started <ArrowRight size={18} aria-hidden /></Link>
            <a className="land-secondary" href="#how-it-works">See how it works <ArrowDown size={16} aria-hidden /></a>
          </div>
        </div>
      </section>
      <section className="land-section land-reveal" id="how-it-works" aria-labelledby="how-heading">
        <div className="land-reveal-content">
          <p className="land-kicker">THE LEARNING LOOP</p>
          <h2 id="how-heading">From “I watched it” to “I built it.”</h2>
          <ol className="land-grid">
            {steps.map(({ title, text, icon: Icon }, i) => <li key={title}>
              <div className="land-card-top"><Icon size={23} aria-hidden /><span>0{i + 1}</span></div>
              <h3>{title}</h3><p>{text}</p>
            </li>)}
          </ol>
        </div>
      </section>
      <section className="land-section land-reveal land-paths" aria-labelledby="paths-heading">
        <div className="land-reveal-content">
          <div><p className="land-kicker">MORE THAN CODING</p><h2 id="paths-heading">Choose what you want to practise.</h2>
            <p>Build a study checklist, make a spreadsheet decision, write a recommendation, design a poster, or test a prompt. Start with one project, not a list of courses.</p></div>
          <ul>{paths.map(path => <li key={path}><Check size={16} aria-hidden />{path}</li>)}</ul>
        </div>
      </section>
      <section className="land-section land-reveal land-final" aria-labelledby="start-heading">
        <div className="land-reveal-content">
          <p className="land-kicker">START SMALL</p>
          <h2 id="start-heading">Make something you can show.</h2>
          <p>Pick your skill, build at your own pace, and take the next project when you’re ready.</p>
          <Link className="land-button" to="/account">Get Started <ArrowRight size={18} aria-hidden /></Link>
        </div>
      </section>
    </main>
    <footer className="land-footer"><strong>DOLOOP</strong><Link to="/web-pilot">Try the free web pilot</Link><Link to="/app">Open existing workspace</Link></footer>
  </div>
}

