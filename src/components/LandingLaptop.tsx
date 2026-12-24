import { ClipboardCheck, CircleCheck } from 'lucide-react'

/** Restored original CSS workspace mockup from the earlier landing. Static. */
export function LandingLaptop() {
  return <figure className="land-preview">
    <figcaption className="land-preview-caption">Example practice workspace</figcaption>
    <div className="land-preview-lid">
      <div className="land-preview-camera" aria-hidden="true" />
      <div className="land-preview-screen">
        <div className="land-preview-toolbar"><span>DELETUTO / Web Development / Level 1</span><strong>Accessible Navigation Drawer</strong><span>Sample draft</span></div>
        <div className="land-preview-panes">
          <div className="land-preview-brief">
            <span className="land-preview-label">Challenge brief</span>
            <strong>Accessible Navigation Drawer</strong>
            <p>Build a keyboard-navigable mobile drawer. Keep focus inside it while open and return focus to the trigger on Escape.</p>
            <p className="land-preview-criterion"><ClipboardCheck size={16} aria-hidden /> State uses aria-expanded</p>
            <p className="land-preview-criterion"><ClipboardCheck size={16} aria-hidden /> Escape restores focus</p>
          </div>
          <div className="land-preview-editor">
            <div className="land-preview-editor-head"><span>drawer.js</span><span>Example revision</span></div>
            <pre><code><span>function</span>{' closeDrawer() {\n  drawer.hidden = true;\n  trigger.setAttribute("aria-expanded", "false");\n  trigger.focus(); '}<em>// Return keyboard focus</em>{'\n}'}</code></pre>
            <div className="land-preview-check"><CircleCheck size={15} aria-hidden /> Example fix: return focus to the trigger.</div>
          </div>
          <div className="land-preview-hint"><span className="land-preview-label">Guided hint</span><p>What happens when a keyboard user presses Tab on the last link inside the open drawer?</p></div>
        </div>
      </div>
    </div>
    <div className="land-preview-base" aria-hidden="true" />
  </figure>
}
