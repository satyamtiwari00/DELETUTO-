import { useEffect, useRef } from 'react'
import { ArrowDown, ArrowRight, Check, Compass, Flag, Layers3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import './landing.css'

const steps = [
  { title: 'Find a starting point', text: 'Choose a skill and answer five short questions. Get one project at a level you can start with.', icon: Compass },
  { title: 'Build one small step at a time', text: 'Follow a clear brief. When you get stuck, reveal a hint rather than copying a finished answer.', icon: Layers3 },
  { title: 'Show what changed', text: 'Submit proof, review the rubric and revise. Keep the finished project in your portfolio.', icon: Flag },
]

const paths = ['Web development', 'Data and spreadsheets', 'Communication', 'Design and storytelling', 'Applied AI']

export default function LandingPage() {
  const landing = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const root = landing.current
    if (!root || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed')
          observer.unobserve(entry.target)
        }
      }
    }, { threshold: 0.13 })
    const items = root.querySelectorAll('.land-reveal')
    items.forEach(item => observer.observe(item))
    return () => observer.disconnect()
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
    <main id="main-content">
      <section className="land-hero" aria-labelledby="land-heading">
        <div className="land-hero-copy">
          <p className="land-kicker">PRACTICAL LEARNING</p>
          <h1 id="land-heading">You watched the tutorial.<br /><em>Now build it yourself.</em></h1>
          <p className="land-intro">DOLOOP helps you turn what you learned into something you can show. Pick a skill, build a real project in small steps, and keep proof of how you improved.</p>
          <div className="land-actions">
            <Link className="land-button" to="/account">Get Started <ArrowRight size={18} aria-hidden /></Link>
            <a className="land-secondary" href="#how-it-works">See how it works <ArrowDown size={16} aria-hidden /></a>
          </div>
        </div>
        <figure className="land-device" aria-hidden="true">
          <div className="land-device-light" />
          <div className="land-laptop">
            <div className="land-lid">
              <div className="land-screen">
                <div className="land-screen-nav"><i>◈</i> DOLOOP <span>YOUR WORKSPACE</span></div>
                <div className="land-screen-main">
                  <div><p>NEXT PROJECT</p><strong>Build a study checklist</strong><small>Turn a tutorial into something that works.</small></div>
                  <div className="land-screen-task"><Check size={14} /> Add a task</div>
                  <div className="land-screen-task"><Check size={14} /> Mark it complete</div>
                  <div className="land-screen-task current"><span /> Keep progress after refresh</div>
                </div>
              </div>
            </div>
            <div className="land-laptop-base"><span /></div>
          </div>
        </figure>
      </section>
      <section className="land-section land-reveal" id="how-it-works" aria-labelledby="how-heading">
        <p className="land-kicker">THE LEARNING LOOP</p>
        <h2 id="how-heading">From “I watched it” to “I built it.”</h2>
        <ol className="land-grid">
          {steps.map(({ title, text, icon: Icon }, i) => <li key={title}>
            <div className="land-card-top"><Icon size={23} aria-hidden /><span>0{i + 1}</span></div>
            <h3>{title}</h3><p>{text}</p>
          </li>)}
        </ol>
      </section>
      <section className="land-section land-reveal land-paths" aria-labelledby="paths-heading">
        <div><p className="land-kicker">MORE THAN CODING</p><h2 id="paths-heading">Choose what you want to practise.</h2>
          <p>Build a study checklist, make a spreadsheet decision, write a recommendation, design a poster, or test a prompt. Start with one project, not a list of courses.</p></div>
        <ul>{paths.map(path => <li key={path}><Check size={16} aria-hidden />{path}</li>)}</ul>
      </section>
      <section className="land-section land-reveal land-final" aria-labelledby="start-heading">
        <p className="land-kicker">START SMALL</p>
        <h2 id="start-heading">Make something you can show.</h2>
        <p>Pick your skill, build at your own pace, and take the next project when you’re ready.</p>
        <Link className="land-button" to="/account">Get Started <ArrowRight size={18} aria-hidden /></Link>
      </section>
    </main>
    <footer className="land-footer"><strong>DOLOOP</strong><Link to="/web-pilot">Try the free web pilot</Link><Link to="/app">Open existing workspace</Link></footer>
  </div>
}
