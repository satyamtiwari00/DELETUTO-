import { PublicPageContent } from '../components/PublicPageContent'
import { useRef, useState } from 'react'
import { ArrowRight, BadgeCheck, CircleCheck, ClipboardCheck, MessageSquare, PencilLine, RotateCw, Instagram, House, Workflow, Layers3, Code2, ArrowDown } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLandingMotion } from '../lib/useLandingMotion'
import { ThemeGlyph } from '../components/ui/theme-glyph'
import { chooseTheme } from '../lib/appearance'
import { DoloopMark } from '../components/DoloopMark'
import { LandingLaptop } from '../components/LandingLaptop'
import { InteractiveHoverLink } from '../components/ui/interactive-hover-button'
import { Dock, DockItem, DockLabel, DockIcon } from '../components/ui/dock'
import { SUPPORT_EMAIL, supportMail, INSTAGRAM_URL } from '../lib/contact'

const steps = [
  { title: 'Attempt a real task', text: 'Start from a realistic brief and build your own solution without copying a video.', icon: PencilLine },
  { title: 'Check your work', text: 'Run checks against the challenge criteria before submitting.', icon: ClipboardCheck },
  { title: 'Understand the feedback', text: 'See what worked, what needs attention, and what to try next.', icon: MessageSquare },
  { title: 'Revise your solution', text: 'Improve your own draft and keep a record of your attempts.', icon: RotateCw },
  { title: 'Save proof of improvement', text: 'Keep before-and-after evidence of your work in this browser.', icon: BadgeCheck },
]

const domains = [
  { name: 'Web Development', text: 'Semantic HTML, responsive layouts and accessible interactions.', route: '/web-pilot', label: 'Practice Web Development' },
  { name: 'Communication', text: 'Clear writing, concise updates, professional requests and presentations.', route: '/free-path/communication', label: 'Practice Communication Skills' },
  { name: 'UI/UX Design', text: 'Design accessible interfaces and test practical user flows.', route: '/free-path/design', label: 'Practice UI/UX Design' },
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
  const [revised, setRevised] = useState(false)
  const landing = useRef<HTMLDivElement>(null)
  const activeSection = useLandingMotion(landing)
  return <div className="land-root" ref={landing}>
    <link rel="stylesheet" href="/landing.css" />
    <span className="land-viewport-measure" aria-hidden="true" />
    <a className="land-skip" href="#main-content">Skip to content</a>
    <header className="land-header">
      <div className="land-container land-bar">
        <Link className="land-wordmark" to="/" aria-label="DELETUTO home">
          <DoloopMark full />
        </Link>
        <div className="land-account-links"><Link className="land-text-link" to="/account">Sign in</Link><Link className="land-button" to="/account?mode=signup">Sign up</Link></div>
      </div>
    </header>
    <nav aria-label="Primary" className="land-dock-nav bottom-dock no-print">
          <Dock>
            {[
              { label: 'Home', href: '#main-content', icon: House },
              { label: 'How it works', href: '#how-it-works', icon: Workflow },
              { label: 'Skills', href: '#skills', icon: Layers3 },
              { label: 'Example', href: '#demonstration', icon: Code2, ArrowDown },
            ].map(({ label, href, icon: Icon }) => <DockItem key={href}>
              <a href={href} aria-label={label} aria-current={activeSection === href.slice(1) ? "location" : undefined}>
                <DockIcon><Icon /></DockIcon>
                <DockLabel>{label}</DockLabel>
              </a>
            </DockItem>)}
            <DockItem>
              <button type="button" aria-label="Toggle color theme" onClick={() => chooseTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light')}>
                <DockIcon><ThemeGlyph /></DockIcon><DockLabel>Theme</DockLabel>
              </button>
            </DockItem>
          </Dock>
        </nav>
    <main id="main-content" tabIndex={-1}>
      <section className="land-container land-hero" aria-labelledby="land-heading">
        <div className="land-hero-copy">
          <p className="land-kicker"><span className="land-stage-label">01 / Begin</span> Independent practice for beginners</p>
          <h1 id="land-heading">Beyond tutorials.<br /><span>Build it yourself.</span></h1>
          <p className="land-intro">Try a real task in web development, communication or UI/UX design. Get feedback, revise your work and save both versions.</p>
          <div className="land-actions">
            <InteractiveHoverLink to="/app" text="Start practicing" />
            <Link className="land-button land-button-secondary" to="/challenges">Explore challenges</Link>
          </div>
        </div>
        <div className="land-hero-loop" aria-label="The learning loop">
          {['Attempt', 'Check', 'Feedback', 'Revise', 'Save proof'].map((step, index) => <span key={step}>{index > 0 && <span className="land-loop-arrow" aria-hidden="true">→</span>}<span>{step}</span></span>)}
        </div>
        <LandingLaptop />
        <a className="land-scroll-cue" href="#how-it-works"><ArrowDown size={15} aria-hidden /> Scroll to explore</a>
      </section>
      <section className="land-band land-story" id="how-it-works" aria-labelledby="how-heading">
        <div className="land-container land-story-stage">
          <div className="land-story-heading">
            <p className="land-kicker"><span className="land-stage-label">03 / Improve</span> The learning loop</p>
            <h2 id="how-heading">From a first attempt to work you can show.</h2>
          </div>
          <div className="land-story-orbit" aria-hidden="true">
            <svg className="land-story-curve" viewBox="0 0 1000 180" preserveAspectRatio="none"><path d="M 25 24 Q 500 280 975 24" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="5 7"/></svg>
            {steps.map(({icon: Icon}, i) => <span className="land-story-node" key={i}><Icon size={28} /><small>{['Attempt','Check','Feedback','Revise','Save proof'][i]}</small></span>)}
          </div>
          <ol className="land-loop land-story-cards">
            {steps.map(({ title, text, icon: Icon }, i) => <li key={title}>
              <div className="land-card-top"><span>Step {i + 1}</span><Icon size={19} aria-hidden /></div>
              <h3>{title}</h3><p>{text}</p>
            </li>)}
          </ol>
          <div className="land-story-meter" aria-hidden="true"><span className="land-story-index">01</span><div><i /></div><span>05</span></div>
        </div>
      </section>
      <section className="land-band land-band-flat land-reveal" id="skills" aria-labelledby="paths-heading">
        <div className="land-container land-reveal-content">
          <div className="land-section-head">
            <div><p className="land-kicker">Practice paths</p><h2 id="paths-heading">What do you want to practice?</h2></div>
            <p>Start with a small task in one of three available learning paths.</p>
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
          <p className="land-kicker">Web development example</p>
          <h2 id="evidence-heading">See how one challenge turns into saved proof.</h2>
          <div className="land-evidence">
            <article><div className="land-card-top"><h3>1. First attempt</h3><span className="land-chip land-chip-warning">Needs revision</span></div>
              <pre><code>{before}</code></pre><p><strong>Feedback identified:</strong> A clickable div is not keyboard-accessible by default.</p>
            </article>
            <article><div className="land-card-top"><h3>2. Revised solution &amp; saved proof</h3><span className="land-chip land-chip-success">Revised</span></div>
              <pre><code>{after}</code></pre><p><strong>Before-and-after evidence:</strong> Use a native button and indicate open or closed state with aria-expanded.</p>
            </article>
          </div>
          <aside className="draft-example" aria-label="Communication example">
          <div className="draft-sheet">
            <div className="draft-caption"><PencilLine size={17} aria-hidden /> Communication example</div>
            <h2>Ask for a project review</h2>
            <div className="draft-tabs" role="group" aria-label="Compare drafts">
              <button type="button" aria-pressed={!revised} onClick={() => setRevised(false)}>First draft</button>
              <button type="button" aria-pressed={revised} onClick={() => setRevised(true)}>Revision</button>
            </div>
            <div aria-live="polite" aria-atomic="true">
              <blockquote>{revised ? '“Could you review the sign-up form by Friday at 3 pm and flag any unclear labels?”' : '“Hey, could you take a look at my project when you have time?”'}</blockquote>
              <div className="draft-note">
                {revised ? <CircleCheck size={18} aria-hidden /> : <MessageSquare size={18} aria-hidden />}
                <div><strong>{revised ? 'What changed' : 'Feedback'}</strong>
                  <p>{revised ? 'The reviewer knows which form to check, what to flag and when to reply.' : 'Which part needs a review? Name one thing to check and give a deadline.'}</p>
                </div>
              </div>
            </div>
          </div>
        </aside>
        </div>
      </section>
      <section className="land-band land-band-flat land-final land-reveal" aria-labelledby="start-heading">
        <div className="land-container land-reveal-content">
          <h2 id="start-heading">What can you build on your own?</h2>
          <InteractiveHoverLink to="/level-1" text="Start your first challenge" />
        </div>
      </section>
      <section className="land-band"><div className="land-container"><PublicPageContent path="/" /></div></section>
    </main>
    <footer className="land-footer" aria-label="DELETUTO footer">
      <div className="land-container">
        <div className="land-footer-grid">
          <div className="land-footer-brand">
            <Link className="land-wordmark" to="/" aria-label="DELETUTO home"><DoloopMark full /></Link>
            <p>Try a task. Improve your draft. Show what changed.</p>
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
            <a href="/about">About DELETUTO</a>
            <a href="/contact">Contact DELETUTO</a>
            <a href="/pricing">Pricing</a>
            <a href="/refunds">Refunds and cancellations</a>
            <a href={supportMail('DELETUTO help request')}>Help and support</a>
            <a href={supportMail('DELETUTO feedback')}>Send feedback</a>
            <a href={supportMail('DELETUTO bug report')}>Report a bug</a>
            <a href={supportMail('DELETUTO partnership inquiry')}>Partnership inquiries</a>
          </nav>
          <div className="land-footer-links">
            <h2>Contact</h2>
            <a className="land-footer-email" href={supportMail()}>{SUPPORT_EMAIL}</a>
            {INSTAGRAM_URL && <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="gap-2"><Instagram size={18} aria-hidden />Instagram</a>}
            <Link to="/settings#your-data">Data and privacy controls</Link>
            <a href="/privacy">Privacy Policy</a>
            <a href="/delete-account">Request account deletion</a>
            <a href="/terms">Terms of Use</a>
            <a href="/font-licenses.html">Font licenses</a>
          </div>
        </div>
        <div className="land-footer-bottom"><span>© {new Date().getFullYear()} DELETUTO</span><span>Beyond tutorials. Build it yourself.</span></div>
      </div>
    </footer>
  </div>
}
