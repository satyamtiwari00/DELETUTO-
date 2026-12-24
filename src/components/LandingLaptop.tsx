import { ClipboardCheck, CircleCheck, CircleAlert } from 'lucide-react'

const keyRows = [
  ['esc','F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12','⏻'],
  ['~','1','2','3','4','5','6','7','8','9','0','−','=','⌫'],
  ['tab','Q','W','E','R','T','Y','U','I','O','P','[',']','\\'],
  ['caps','A','S','D','F','G','H','J','K','L',';',"'",'return'],
  ['shift','Z','X','C','V','B','N','M',',','.','/','shift','↑'],
  ['fn','ctrl','alt','⌘','space','⌘','alt','←','↓','→'],
]

/** Original, lightweight CSS 3D hardware. Nothing plays on entry: the lid and
 *  the example revision respond exclusively to natural scrolling. */
export function LandingLaptop() {
  return <figure className="land-preview">
    <figcaption className="land-preview-caption">
      <span className="land-stage-label">02 / Workspace</span>
      <span>Example practice workspace</span>
      <span className="land-preview-caption-note">Scroll to revise</span>
    </figcaption>
    <div className="land-preview-device">
      <div className="land-preview-atmosphere" aria-hidden="true"/>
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
              <div className="land-preview-editor-head"><span>drawer.js</span><span>Example attempt &amp; revision</span></div>
              <div className="land-preview-code-stack">
                <div className="land-preview-code-layer land-preview-before">
                  <pre><code><span>function</span>{' closeDrawer() {\n  drawer.hidden = true;\n  // Focus is not restored\n}'}</code></pre>
                  <div className="land-preview-check land-preview-check-pending"><CircleAlert size={15} aria-hidden /> Example issue: keyboard focus is lost.</div>
                </div>
                <div className="land-preview-code-layer land-preview-after">
                  <pre><code><span>function</span>{' closeDrawer() {\n  drawer.hidden = true;\n  trigger.setAttribute("aria-expanded", "false");\n  trigger.focus(); '}<em>// Return keyboard focus</em>{'\n}'}</code></pre>
                  <div className="land-preview-check"><CircleCheck size={15} aria-hidden /> Example fix: return focus to the trigger.</div>
                </div>
              </div>
            </div>
            <div className="land-preview-hint"><span className="land-preview-label">Guided hint</span><p>What happens when a keyboard user presses Tab on the last link inside the open drawer?</p></div>
          </div>
        </div>
      </div>
      <div className="land-preview-deck-wrap" aria-hidden="true">
        <div className="land-preview-hinge"/>
        <div className="land-preview-deck">
          <div className="land-preview-keyboard">
            {keyRows.map((row,i)=><div className="land-preview-keyrow" key={i}>{row.map((key,j)=><span key={j} className={key==='space'?'land-preview-space':key==='shift'||key==='return'?'land-preview-wide':''}>{key==='space'?'':key}</span>)}</div>)}
          </div>
          <div className="land-preview-trackpad"/>
        </div>
        <div className="land-preview-front"/>
      </div>
    </div>
  </figure>
}
