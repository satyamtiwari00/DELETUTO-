import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, BadgeCheck, ClipboardCheck, Menu, PencilLine, RotateCw, Target, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { parabolicSectionOffset } from '../lib/parabolicScroll'
import { DoloopMark } from '../components/DoloopMark'
import './landing.css'

const steps = [
  { label: 'Skill', title: 'Pick a skill to practice', text: 'Choose a skill you want to use independently, from HTML to design, writing, data or applied AI.', icon: Target },
  { label: 'Task', title: 'Start with a specific task', text: 'Read the brief and the deliverables before you write your first draft. You will know what to build and what to check.', icon: ClipboardCheck },
  { label: 'Build', title: 'Make your first attempt', text: 'Build a draft before looking for a complete solution. Use a hint if you get stuck on the next step.', icon: PencilLine },
  { label: 'Check', title: 'Check the draft and revise it', text: 'Where automated checks are available, use them alongside the rubric. Fix one concrete issue, then check again.', icon: RotateCw },
  { label: 'Proof', title: 'Keep a record of your improvement', text: 'Compare your first and latest attempts. Save evidence of what changed in this browser.', icon: BadgeCheck },
]

const domains = [
  { name: 'Web Development', text: 'Semantic HTML, responsive layouts, accessible interactions, and state logic.', route: '/level-1', label: 'View Level 1 path' },
  { name: 'Communication', text: 'Clear writing, concise updates, and structured recommendations.', route: '/challenges/club-room-decision-memo', label: 'Try a writing challenge' },
  { name: 'UI/UX Design', text: 'Information hierarchy, accessible components, and layouts that communicate clearly.', route: '/challenges/accessible-event-notice', label: 'Try a design challenge' },
  { name: 'Data Analysis', text: 'Work with messy tables, compare metrics, and summarize findings accurately.', route: '/data-path', label: 'View the Data Practice Path' },
  { name: 'Applied AI', text: 'Prompt evaluation, structured extraction, and failure-mode testing.', route: '/challenges/support-triage-prompt', label: 'Try a prompt challenge' },
  { name: 'Content Creation', text: 'Short-form scripting, visual pacing, and building a finished reel.', route: '/challenges/educational-reel-mission', label: 'Try a content challenge' },
]

const before = '<div class="nav-toggle" onclick="openMenu()">\n  Menu\n</div>'
const after = '<button type="button" aria-expanded="false" aria-controls="drawer">\n  Menu\n</button>'

export default function LandingPage() {
  const landing = useRef<HTMLDivElement>(null)
  const navToggle = useRef<HTMLButtonElement>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [stage, setStage] = useState(0)
  const active = steps[stage]
  const StageIcon = active.icon
  useEffect(() => {
    if (!menuOpen) return
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setMenuOpen(false); navToggle.current?.focus() }
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [menuOpen])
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
      <div className="land-container land-bar">
        <Link className="land-wordmark" to="/" aria-label="DOLOOP home"><DoloopMark /> DOLOOP</Link>
        <nav className="land-desktop-nav" aria-label="Primary">
          <a href="#how-it-works">How it works</a><a href="#skills">Practice domains</a><Link to="/challenges">Challenges</Link>
        </nav>
        <div className="land-account-links">
          <Link className="land-text-link" to="/account">Sign in</Link>
          <button ref={navToggle} className="land-menu-toggle" type="button" aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={menuOpen} aria-controls="land-mobile-nav" onClick={() => setMenuOpen(open => !open)}>
            {menuOpen ? <X size={21} aria-hidden /> : <Menu size={21} aria-hidden />}
          </button>
        </div>
      </div>
      <nav id="land-mobile-nav" className="land-container land-mobile-nav" aria-label="Mobile primary" hidden={!menuOpen}>
        <a href="#how-it-works" onClick={() => setMenuOpen(false)}>How it works <ArrowRight size={16} aria-hidden /></a>
        <a href="#skills" onClick={() => setMenuOpen(false)}>Practice domains <ArrowRight size={16} aria-hidden /></a>
        <Link to="/challenges" onClick={() => setMenuOpen(false)}>Challenges <ArrowRight size={16} aria-hidden /></Link>
      </nav>
    </header>
    <main id="main-content" tabIndex={-1}>
      <section className="land-container land-hero" aria-labelledby="land-heading">
        <div>
          <p className="land-kicker">Learn by doing</p>
          <h1 id="land-heading">Practice real tasks.<br /><em>Keep the proof.</em></h1>
          <p className="land-intro">Choose a challenge. Build your own draft, check it against the brief, then keep a record of what you improved.</p>
          <div className="land-actions">
            <Link className="land-button" to="/account">Start first challenge <ArrowRight size={18} aria-hidden /></Link>
            <a className="land-text-link" href="#how-it-works">See the loop <ArrowDown size={15} aria-hidden /></a>
          </div>
        </div>
        <article className="land-example" aria-labelledby="land-example-title">
          <div className="land-example-head"><p className="land-kicker">Web development / Level 1</p><span className="land-chip">Worked example</span></div>
          <h2 id="land-example-title">Accessible Navigation Drawer</h2>
          <p>Build a Menu button that communicates whether the navigation is open or closed.</p>
          <dl className="land-example-spec">
            <div><dt>Build</dt><dd>A native Menu button</dd></div>
            <div><dt>Check</dt><dd>Open/closed state and keyboard focus</dd></div>
            <div><dt>Keep</dt><dd>First draft and revised markup</dd></div>
          </dl>
          <Link className="land-example-link" to="/challenges/accessible-navigation-drawer">Open challenge <ArrowUpRight size={16} aria-hidden /></Link>
        </article>
      </section>
      <section className="land-band land-reveal" id="how-it-works" aria-labelledby="how-heading">
        <div className="land-container land-reveal-content">
          <p className="land-kicker">The learning loop</p>
          <h2 id="how-heading">Five steps from skill to proof.</h2>
          <div className="land-stage-grid" role="group" aria-label="Learning loop stages">
            {steps.map(({ label }, index) => <button type="button" key={label} className="land-stage-button" aria-pressed={stage === index} onClick={() => setStage(index)}><span>{String(index + 1).padStart(2, '0')}</span>{label}</button>)}
          </div>
          <div className="land-stage-panel" aria-live="polite">
            <StageIcon size={23} aria-hidden />
            <div><h3>{active.title}</h3><p>{active.text}</p></div>
          </div>
        </div>
      </section>
      <section className="land-band land-reveal" id="skills" aria-labelledby="paths-heading">
        <div className="land-container land-reveal-content">
          <p className="land-kicker">Choose where to start</p>
          <h2 id="paths-heading">Practice domains</h2>
          <ul className="land-domain-list">
            {domains.map(({ name, text, route }) => <li key={name}><Link to={route}><span><strong>{name}</strong><span>{text}</span></span><ArrowUpRight size={17} aria-hidden /></Link></li>)}
          </ul>
        </div>
      </section>
      <section className="land-band land-reveal" id="demonstration" aria-labelledby="evidence-heading">
        <div className="land-container land-reveal-content">
          <p className="land-kicker">Worked example</p>
          <h2 id="evidence-heading">Proof shows what changed.</h2>
          <div className="land-evidence">
            <article><h3>First draft</h3><pre><code>{before}</code></pre><p>A clickable <code>div</code> does not receive keyboard focus by default.</p></article>
            <article><h3>Revised markup</h3><pre><code>{after}</code></pre><p>A native button receives focus and exposes its closed state. Keyboard behavior still needs testing.</p></article>
          </div>
        </div>
      </section>
      <section className="land-band land-final land-reveal" aria-labelledby="start-heading">
        <div className="land-container land-reveal-content">
          <h2 id="start-heading">Start with one real task.</h2>
          <Link className="land-button" to="/account">Start first challenge <ArrowRight size={18} aria-hidden /></Link>
        </div>
      </section>
    </main>
    <footer className="land-footer"><div className="land-container"><strong>DOLOOP</strong><a href="#how-it-works">How it works</a><Link to="/challenges">Challenges</Link><Link to="/web-pilot">Free web pilot</Link></div></footer>
  </div>
}
