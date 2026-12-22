import { useEffect, useRef } from 'react'
import { ArrowRight, BadgeCheck, CircleCheck, ClipboardCheck, MessageSquare, PencilLine, RotateCw, Instagram } from 'lucide-react'
import { Link } from 'react-router-dom'
import { parabolicSectionOffset } from '../lib/parabolicScroll'
import { DoloopMark } from '../components/DoloopMark'
import { SUPPORT_EMAIL, supportMail, INSTAGRAM_URL } from '../lib/contact'
import './landing.css'

const steps = [
  { title: 'Attempt a real task', text: 'Start from a realistic brief and build your own solution without copying a video.', icon: PencilLine },
  { title: 'Check your work', text: 'Run checks against the challenge criteria before submitting.', icon: ClipboardCheck },
  { title: 'Understand the feedback', text: 'See what worked, what needs attention, and what to try next.', icon: MessageSquare },
  { title: 'Revise your solution', text: 'Improve your own draft and keep a record of your attempts.', icon: RotateCw },
  { title: 'Save proof of improvement', text: 'Keep before-and-after evidence of your work in this browser.', icon: BadgeCheck },
]

const domains = [
  { name: 'Web Development', text: 'Semantic HTML, responsive layouts and accessible interactions.', route: '/web-pilot', label: 'Open free learning path' },
  { name: 'Communication', text: 'Clear writing, concise updates, professional requests and presentations.', route: '/free-path/communication', label: 'Open free learning path' },
  { name: 'UI/UX Design', text: 'Design accessible interfaces and test practical user flows.', route: '/free-path/design', label: 'Open free learning path' },
  { name: 'Data Analysis', text: 'Work with messy tables and summarize findings accurately.' },
  { name: 'Applied AI', text: 'Prompt evaluation, structured extraction, and failure-mode testing.' },
  { name: 'Content Creation', text: 'Short-form scripting, visual pacing, and building a finished reel.' },
  { name: 'Automation & No-Code', text: 'Workflow design and practical automation.' },
  { name: 'Marketing & Growth', text: 'Campaign planning and evaluation.' },
  { name: 'Business & Entrepreneurship', text: 'Customer research and practical business planning.' },
  { name: 'Cybersecurity & Digital Safety', text: 'Recognize risks and protect information.' },
  { name: 'Science & Engineering', text: 'Test ideas through practical experiments.' },
]

const before = '<div class="nav-toggle" onclick="openMenu()">\n  Menu\n</div>'
const after = '<button type="button" aria-expanded="false" aria-controls="drawer">\n  Menu\n</button>'

export default function LandingPage() {
  const landing = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const root = landing.current
    if (!root || !window.matchMedia) return
    const sections = Array.from(root.querySelectorAll<HTMLElement>('.land-reveal'))
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const viewport = root.querySelector<HTMLElement>('.land-viewport-measure')
    const mobile = window.matchMedia('(max-width: 760px)')
    let frame = 0
    let layoutDirty = true
    let compact = mobile.matches
    let viewportHeight = 0
    let tops: number[] = []
    const previous = Array<string | undefined>(sections.length).fill(undefined)
    let disposed = false

    const update = () => {
      frame = 0
      if (motion.matches) {
        sections.forEach((section, index) => {
          if (previous[index] === undefined) return
          section.style.removeProperty('--land-x')
          section.style.removeProperty('--land-y')
          section.style.removeProperty('--land-opacity')
          previous[index] = undefined
        })
        return
      }
      const scroll = Math.max(0, window.scrollY)
      if (layoutDirty) {
        // Measure layout once per resize/content change, not on the scroll path.
        // 100svh stays stable as a mobile browser's controls collapse.
        const layoutScroll = window.scrollY
        viewportHeight = viewport?.offsetHeight || window.innerHeight
        compact = mobile.matches
        tops = sections.map(section => section.getBoundingClientRect().top + layoutScroll)
        layoutDirty = false
      }
      const scale = Math.min(4, Math.max(1, window.devicePixelRatio || 1))
      const snap = (value: number) => Math.round(value * scale) / scale
      sections.forEach((section, index) => {
        const top = tops[index]
        const offset = parabolicSectionOffset(top - scroll, viewportHeight, index % 2 === 0 ? -1 : 1, compact, top)
        const x = snap(offset.x) + 'px'
        const y = snap(offset.y) + 'px'
        const opacity = offset.opacity.toFixed(3)
        const key = x + '/' + y + '/' + opacity
        if (previous[index] === key) return
        previous[index] = key
        section.style.setProperty('--land-x', x)
        section.style.setProperty('--land-y', y)
        section.style.setProperty('--land-opacity', opacity)
      })
    }
    const schedule = () => { if (!disposed && !frame) frame = window.requestAnimationFrame(update) }
    const invalidate = () => { layoutDirty = true; schedule() }
    const resize = () => { if (!viewport || !window.ResizeObserver) invalidate() }
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(invalidate)
    observer?.observe(root)
    if (viewport) observer?.observe(viewport)
    sections.forEach(section => observer?.observe(section))
    void document.fonts?.ready.then(invalidate, () => {})
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', resize)
    mobile.addEventListener?.('change', invalidate)
    motion.addEventListener?.('change', invalidate)
    schedule()
    return () => {
      disposed = true
      if (frame) window.cancelAnimationFrame(frame)
      observer?.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', resize)
      mobile.removeEventListener?.('change', invalidate)
      motion.removeEventListener?.('change', invalidate)
    }
  }, [])
  return <div className="land-root" ref={landing}>
    <span className="land-viewport-measure" aria-hidden="true" />
    <a className="land-skip" href="#main-content">Skip to content</a>
    <header className="land-header">
      <div className="land-container land-bar">
        <Link className="land-wordmark" to="/" aria-label="DOLOOP home">
          <DoloopMark />
          DOLOOP
        </Link>
        <nav aria-label="Primary">
          <a href="#how-it-works">How it works</a><a href="#skills">Skills</a><a href="#demonstration">Challenges</a>
        </nav>
        <div className="land-account-links"><Link className="land-text-link" to="/account">Sign in</Link><Link className="land-button" to="/account?mode=signup">Start practicing</Link></div>
      </div>
    </header>
    <main id="main-content" tabIndex={-1}>
      <section className="land-container land-hero" aria-labelledby="land-heading">
        <div className="land-hero-copy">
          <p className="land-kicker">Learn less passively. Build more independently.</p>
          <h1 id="land-heading">Stop watching.<br />Start building.</h1>
          <p className="land-intro">Turn what you already know into skills you can actually use. Practice real tasks, receive focused feedback, and build proof of your progress.</p>
          <div className="land-actions">
            <Link className="land-button" to="/account">Start practicing <ArrowRight size={18} aria-hidden /></Link>
            <Link className="land-button land-button-secondary" to="/challenges">Explore challenges</Link>
          </div>
        </div>
        <figure className="land-preview">
          <figcaption className="land-preview-caption">Example practice workspace</figcaption>
          <div className="land-preview-lid">
            <div className="land-preview-camera" aria-hidden="true" />
            <div className="land-preview-screen">
              <div className="land-preview-toolbar"><span>DOLOOP / Web Development / Level 1</span><strong>Accessible Navigation Drawer</strong><span>Sample draft</span></div>
              <div className="land-preview-panes">
                <div className="land-preview-brief">
                  <span className="land-preview-label">Challenge brief</span>
                  <strong>Accessible Navigation Drawer</strong>
                  <p>Build a keyboard-navigable mobile drawer. Keep focus inside it while open and return focus to the trigger on Escape.</p>
                  <p className="land-preview-criterion"><CircleCheck size={16} aria-hidden /> State uses aria-expanded</p>
                  <p className="land-preview-criterion"><CircleCheck size={16} aria-hidden /> Escape restores focus</p>
                </div>
                <div className="land-preview-editor">
                  <div className="land-preview-editor-head"><span>drawer.js</span><span>Example revision</span></div>
                  <pre><code><span>function</span>{' closeDrawer() {\n  drawer.hidden = true;\n  trigger.setAttribute(\'aria-expanded\', \'false\');\n  trigger.focus(); '}<em>// Return keyboard focus</em>{'\n}'}</code></pre>
                  <div className="land-preview-check"><CircleCheck size={15} aria-hidden /> The trigger receives focus again.</div>
                </div>
                <div className="land-preview-hint"><span className="land-preview-label">Guided hint</span><p>What happens when a keyboard user presses Tab on the last link inside the open drawer?</p></div>
              </div>
            </div>
          </div>
          <div className="land-preview-base" aria-hidden="true" />
        </figure>
      </section>
      <section className="land-band land-reveal" id="how-it-works" aria-labelledby="how-heading">
        <div className="land-container land-reveal-content">
          <p className="land-kicker">The Learning Loop</p>
          <h2 id="how-heading">Learning is not complete until you can apply it independently.</h2>
          <ol className="land-loop">
            {steps.map(({ title, text, icon: Icon }, i) => <li key={title}>
              <div className="land-card-top"><span>Step {i + 1}</span><Icon size={19} aria-hidden /></div>
              <h3>{title}</h3><p>{text}</p>
            </li>)}
          </ol>
        </div>
      </section>
      <section className="land-band land-band-flat land-reveal" id="skills" aria-labelledby="paths-heading">
        <div className="land-container land-reveal-content">
          <div className="land-section-head">
            <div><p className="land-kicker">Practice Domains</p><h2 id="paths-heading">Skills built through doing</h2></div>
            <p>Three free learning paths are available now; more skills are coming soon.</p>
          </div>
          <div className="land-domain-grid">
            {domains.map(({ name, text, route, label }) => <article key={name}>
              <div className="land-card-top"><h3>{name}</h3><span className="land-chip">{route ? 'Free' : 'Coming Soon'}</span></div>
              <p>{text}</p>{route && <Link to={route}>{label} <ArrowRight size={15} aria-hidden /></Link>}
            </article>)}
          </div>
        </div>
      </section>
      <section className="land-band land-reveal" id="demonstration" aria-labelledby="evidence-heading">
        <div className="land-container land-reveal-content">
          <p className="land-kicker">Real Practice Evidence</p>
          <h2 id="evidence-heading">See how one challenge turns into saved proof.</h2>
          <div className="land-evidence">
            <article><div className="land-card-top"><h3>1. First attempt</h3><span className="land-chip land-chip-warning">Needs revision</span></div>
              <pre><code>{before}</code></pre><p><strong>Feedback identified:</strong> A clickable div is not keyboard-accessible by default.</p>
            </article>
            <article><div className="land-card-top"><h3>2. Revised solution &amp; saved proof</h3><span className="land-chip land-chip-success">Revised</span></div>
              <pre><code>{after}</code></pre><p><strong>Before-and-after evidence:</strong> Use a native button and indicate open or closed state with aria-expanded.</p>
            </article>
          </div>
        </div>
      </section>
      <section className="land-band land-band-flat land-final land-reveal" aria-labelledby="start-heading">
        <div className="land-container land-reveal-content">
          <h2 id="start-heading">Your next skill starts with your first attempt.</h2>
          <Link className="land-button" to="/account">Start your first challenge <ArrowRight size={18} aria-hidden /></Link>
        </div>
      </section>
    </main>
    <footer className="land-footer" aria-label="DOLOOP footer">
      <div className="land-container">
        <div className="land-footer-grid">
          <div className="land-footer-brand">
            <Link className="land-wordmark" to="/" aria-label="DOLOOP home"><DoloopMark />DOLOOP</Link>
            <p>Learn by doing. Build practical skills, revise your work, and keep proof of what you can do.</p>
          </div>
          <nav aria-label="Product" className="land-footer-links">
            <h2>Product</h2>
            <a href="#how-it-works">How it works</a>
            <Link to="/explore">Learning paths</Link>
            <Link to="/web-pilot">Free Web Development Path</Link>
            <Link to="/account">Sign in</Link>
          </nav>
          <nav aria-label="Support" className="land-footer-links">
            <h2>Support</h2>
            <a href={supportMail('DOLOOP help request')}>Help and support</a>
            <a href={supportMail('DOLOOP feedback')}>Send feedback</a>
            <a href={supportMail('DOLOOP bug report')}>Report a bug</a>
            <a href={supportMail('DOLOOP partnership inquiry')}>Partnership inquiries</a>
          </nav>
          <div className="land-footer-links">
            <h2>Contact</h2>
            <a className="land-footer-email" href={supportMail()}>{SUPPORT_EMAIL}</a>
            {INSTAGRAM_URL && <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="gap-2"><Instagram size={18} aria-hidden />Instagram</a>}
            <Link to="/settings#your-data">Data and privacy controls</Link>
            <a href="/privacy">Privacy Policy</a>
            <a href="/terms">Terms of Use</a>
            <a href="/font-licenses.html">Font licenses</a>
          </div>
        </div>
        <div className="land-footer-bottom"><span>© 2026 DOLOOP</span><span>Practical learning, one project at a time.</span></div>
      </div>
    </footer>
  </div>
}

