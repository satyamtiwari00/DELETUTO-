import type { Submission } from '../types'

export const STITCH_SOURCE_LIMIT = 12000
export const STITCH_REFLECTION_LIMIT = 1000
export type StitchSource = { html: string; css: string }

export function readStitchSource(value: unknown): StitchSource | undefined {
  if (typeof value !== 'object' || value === null) return
  const { html, css } = value as Partial<StitchSource>
  if (typeof html !== 'string' || typeof css !== 'string') return
  if (html.length > STITCH_SOURCE_LIMIT || css.length > STITCH_SOURCE_LIMIT) return
  return { html, css }
}

export const emptyStitchSource: StitchSource = { html: '', css: '' }

export function stitchStarter(challenge: string): StitchSource {
  if (challenge !== 'accessible-navigation-drawer') return emptyStitchSource
  return {
    html: `<header>
  <button type="button" id="menu-trigger">Menu</button>
</header>

<dialog id="drawer">
  <h2>Site navigation</h2>
  <nav aria-label="Main navigation">
    <ul><li>Overview</li><li>Challenges</li></ul>
  </nav>
  <button type="button" id="close-drawer">Close</button>
</dialog>

<main>
  <h1>Project overview</h1>
  <!-- Add and test the drawer behavior in an editor that runs JavaScript. -->
</main>`,
    css: 'body { font-family: system-ui, sans-serif; }\nheader { padding: 1rem; border-bottom: 1px solid #dedee0; }\nmain { padding: 1rem; }',
  }
}


export function stitchSourceText(submission: Submission): string {
  const source = readStitchSource(submission.practiceSource)
  if (!source || (!source.html.trim() && !source.css.trim())) return submission.explanation
  return [source.html && `<!-- index.html -->\n${source.html}`, source.css && `/* styles.css */\n${source.css}`].filter(Boolean).join('\n\n')
}

const elements = new Set('a abbr article aside b blockquote br button caption cite code dd del details div dl dt em figcaption figure footer h1 h2 h3 h4 h5 h6 header hr i input kbd label li main mark nav ol optgroup option p pre s samp section select small span strong sub summary sup table tbody td textarea th thead tr ul var'.split(' '))
const attributes = new Set('class id title role type for checked disabled hidden name value placeholder open colspan rowspan scope tabindex lang dir'.split(' '))

// The template is inert, and the preview receives a CSP plus an empty sandbox.
export function stitchPreview(source: StitchSource, doc: Document = document): string {
  const content = doc.createElement('template')
  content.innerHTML = source.html
  const safeElements = Array.from(content.content.querySelectorAll('*'))
  for (const node of safeElements) {
    if (!elements.has(node.localName) || node.namespaceURI !== 'http://www.w3.org/1999/xhtml') { node.remove(); continue }
    for (const attr of node.getAttributeNames()) {
      if (!attributes.has(attr) && !/^aria-[a-z-]+$/.test(attr)) node.removeAttribute(attr)
    }
  }
  const css = source.css.replaceAll('<', '\\3c ')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:1rem;font:16px system-ui,sans-serif}${css}</style></head><body>${content.innerHTML}</body></html>`
}


export function checkStitchSource(source: StitchSource, challenge?: string, doc: Document = document) {
  const template = doc.createElement('template')
  template.innerHTML = source.html
  const root = template.content
  const ids = Array.from(root.querySelectorAll('[id]'), element => element.id)
  const authoredScripts = !!root.querySelector('script') || Array.from(root.querySelectorAll('*')).some(element => element.getAttributeNames().some(name => name.startsWith('on')))
  if (challenge === 'accessible-navigation-drawer') {
    const trigger = root.querySelector('button[aria-expanded="true"],button[aria-expanded="false"]')
    const panel = trigger?.getAttribute('aria-controls')
    const dialog = root.querySelector('dialog,[role="dialog"][aria-modal="true"]')
    const labelledBy = dialog?.getAttribute('aria-labelledby')?.split(/\s+/) ?? []
    const idLabels = Array.from(root.querySelectorAll('[id]'))
    return [
      { label: 'Native button includes aria-expanded and controls the dialog.', passed: Boolean(panel && panel === dialog?.id) },
      { label: 'Drawer has dialog semantics.', passed: Boolean(dialog) },
      { label: 'Drawer has an accessible name.', passed: Boolean(dialog?.getAttribute('aria-label')?.trim() || labelledBy.some(id => idLabels.some(label => label.id === id && label.textContent?.trim()))) },
    ]
  }
  root.querySelectorAll('script,style,template').forEach(nonVisual => nonVisual.remove())
  return [
    { label: 'Draft includes visible markup.', passed: Boolean(root.textContent?.trim()) },
    { label: 'Element IDs are unique.', passed: ids.length === new Set(ids).size },
    { label: 'No scripts or inline event handlers required by this static preview.', passed: !authoredScripts },
  ]
}

export function stitchChanges(before: Submission, after: Submission): string[] {
  if (before.version === after.version) return []
  const changes: string[] = []
  const priorSource = readStitchSource(before.practiceSource) ?? emptyStitchSource
  const laterSource = readStitchSource(after.practiceSource) ?? emptyStitchSource
  if (priorSource.html !== laterSource.html) changes.push('HTML draft changed.')
  if (priorSource.css !== laterSource.css) changes.push('CSS draft changed.')
  if (before.explanation !== after.explanation) changes.push('Written explanation changed.')
  if (before.evidence !== after.evidence || before.url !== after.url) changes.push('Evidence description or project link changed.')
  const completed = after.deliverablesDone.filter(id => !before.deliverablesDone.includes(id)).length
  if (completed) changes.push(`Reported ${completed} additional deliverable${completed === 1 ? '' : 's'} complete.`)
  return changes
}
