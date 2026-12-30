export const PILOT_KEY = 'doloop:web-pilot:v1'
export const CODE_LIMIT = 16000
const URL_LIMIT = 1200
export const PASS_SCORE = 70
export const PILOT_STORE_LIMIT = 1200000

export const pilotRules = {
  heading: ['Main landmark and one named H1', 'Put one descriptive H1 inside a main element.', 25],
  intro: ['Introductory paragraph', 'Write one non-empty paragraph inside the main element.', 10],
  features: ['Feature list', 'Under id="features", include at least two non-empty list items.', 15],
  action: ['Working in-page call to action', 'Use a link with readable text and href="#features" that points to the features section.', 20],
  spacing: ['Consistent spacing rule', 'Write a CSS rule with padding or gap.', 10],
  layout: ['Flex or Grid declaration', 'Use display: flex or display: grid in a CSS rule.', 10],
  mobile: ['Viewport and responsive breakpoint', 'Add a viewport meta tag using width=device-width and a CSS @media rule with a width condition and real declarations.', 10],
} as const
type Rule = keyof typeof pilotRules
type Task = { id: string; title: string; time: string; brief: string; checks: readonly Rule[]; critical: readonly Rule[] }
export const webTasks: readonly Task[] = [
  { id: 'structure', title: 'Build a semantic HTML page', time: '15–20 min', brief: 'A reading club needs a short introduction. Use semantic HTML (tags that describe their purpose, such as <main>, <h1> and <p>). Include one descriptive heading and an introductory paragraph inside the main element.', checks: ['heading', 'intro'], critical: ['heading', 'intro'] },
  { id: 'call-to-action', title: 'Link to a feature list', time: '15–20 min', brief: 'Add a meaningful jump link so visitors can find two club activities without scrolling through the full page.', checks: ['features', 'action'], critical: ['features', 'action'] },
  { id: 'spacing', title: 'Style a readable section', time: '20–25 min', brief: 'Style the introduction so its text has room to breathe. Use a clear heading, a paragraph and spacing in your CSS.', checks: ['heading', 'intro', 'spacing'], critical: ['spacing'] },
  { id: 'layout', title: 'Lay out feature cards', time: '20–30 min', brief: 'Organize at least two activities as a list. Use Flexbox or Grid and give the items space.', checks: ['features', 'layout', 'spacing'], critical: ['features', 'layout'] },
  { id: 'responsive', title: 'Adapt the layout for phones', time: '20–30 min', brief: 'Make the feature layout adapt to a narrower screen. Add the viewport setting and a width-based breakpoint, then compare the desktop and phone previews.', checks: ['features', 'layout', 'mobile'], critical: ['layout', 'mobile'] },
  { id: 'landing-page', title: 'Build your first landing page', time: '60–90 min', brief: 'Build a landing page for a campus reading club. Explain who it is for, show at least two activities, and give visitors a clear action. Build it before opening hints, then test the actual layout in your own browser at phone and desktop widths.', checks: ['heading', 'intro', 'features', 'action', 'spacing', 'layout', 'mobile'], critical: ['heading', 'action', 'mobile'] },
]

export type PilotInput = { html: string; css: string; url: string }
export type Attempt = PilotInput & { at: string }
export type History = { submitted?: Attempt; first: Attempt; latest: Attempt; count: number }
export type PilotData = Record<string, History>
export const emptyInput: PilotInput = { html: '', css: '', url: '' }

export function readPilotInput(raw: unknown): PilotInput | null {
  if (!raw || typeof raw !== 'object') return null
  const { html, css, url } = raw as Partial<PilotInput>
  if (typeof html !== 'string' || typeof css !== 'string' || typeof url !== 'string' ||
    html.length > CODE_LIMIT || css.length > CODE_LIMIT || url.length > URL_LIMIT || !html.trim() && !css.trim()) return null
  const link = url.trim()
  if (link) {
    try {
      const parsed = new URL(link)
      if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return null
    } catch { return null }
  }
  return { html, css, url: link }
}

function readAttempt(raw: unknown): Attempt | null {
  const input = readPilotInput(raw)
  const at = (raw as Attempt | undefined)?.at
  return input && typeof at === 'string' && at.length < 35 && Number.isFinite(Date.parse(at)) ? { ...input, at } : null
}

export function readPilotData(raw: string | null): PilotData {
  if (!raw) return {}
  if (raw.length > PILOT_STORE_LIMIT) throw new Error('Pilot storage is too large.')
  const data: unknown = JSON.parse(raw)
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Pilot storage is not readable.')
  const out: PilotData = {}
  for (const { id } of webTasks) {
    const item = (data as PilotData)[id]
    if (!item) continue
    const first = readAttempt(item.first), latest = readAttempt(item.latest)
    if (!first || !latest || !Number.isSafeInteger(item.count) || item.count < 1) throw new Error('A saved pilot attempt is not readable.')
    const submitted = readAttempt(item.submitted)
    if (item.submitted !== undefined && !submitted) throw new Error('Unreadable submission.')
    out[id] = { first, latest, count: item.count, ...(submitted && { submitted }) }
  }
  return out
}

export function nextHistory(prior: History | undefined, input: PilotInput, at: string): History {
  const attempt = { ...input, at }
  return { ...(prior?.submitted && { submitted: prior.submitted }), first: prior?.first ?? attempt, latest: attempt, count: (prior?.count ?? 0) + 1 }
}

export function assessSignals(task: Task, signals: Record<Rule, boolean>) {
  const total = task.checks.reduce((sum, id) => sum + pilotRules[id][2], 0)
  const earned = task.checks.reduce((sum, id) => sum + (signals[id] ? pilotRules[id][2] : 0), 0)
  const score = Math.round(100 * earned / total)
  return {
    score, passed: score >= PASS_SCORE && task.critical.every(id => signals[id]),
    checks: task.checks.map(id => ({ id, title: pilotRules[id][0], help: pilotRules[id][1], pass: signals[id], critical: task.critical.includes(id) })),
  }
}

export function assessPilot(task: Task, input: PilotInput) {
  // Template content is never connected to the document. The stylesheet is parsed but never applied.
  const template = document.createElement('template')
  template.innerHTML = input.html
  const tree = template.content
  const main = tree.querySelector('main')
  const headings = main?.querySelectorAll('h1')
  const features = tree.querySelector('#features')
  const viewport = Array.from(tree.querySelectorAll('meta[name="viewport" i]')).some(meta => /\bwidth\s*=\s*device-width\b/i.test(meta.getAttribute('content') ?? ''))
  const styles = Array.from(tree.querySelectorAll('style')).map(node => node.textContent ?? '').join('\n') + '\n' + input.css
  const sheet = new CSSStyleSheet()
  sheet.replaceSync(styles)
  let spacing = false, layout = false, mobileRule = false
  const inspect = (list: CSSRuleList, width: boolean, depth = 0) => {
    if (depth > 12) return
    for (const rule of Array.from(list)) {
      if (rule instanceof CSSStyleRule) {
        spacing ||= Array.from(rule.style).some(name =>
          /^(?:padding(?:-(?:top|right|bottom|left|(?:inline|block)(?:-start|-end)?))?|(?:row-|column-)?gap)$/.test(name)
        )
        layout ||= /^(inline-)?(flex|grid)$/.test(rule.style.display)
        mobileRule ||= width && rule.style.length > 0
        if (rule.cssRules) inspect(rule.cssRules, width, depth + 1)
      } else if (rule instanceof CSSMediaRule) {
        inspect(rule.cssRules, width || /\b(?:min-width|max-width|width)\b/i.test(rule.conditionText), depth + 1)
      } else if ('cssRules' in rule) {
        inspect((rule as CSSGroupingRule).cssRules, width, depth + 1)
      }
    }
  }
  inspect(sheet.cssRules, false)
  return assessSignals(task, {
    heading: tree.querySelectorAll('main').length === 1 && tree.querySelectorAll('h1').length === 1 && headings?.length === 1 && !!headings[0].textContent?.trim(),
    intro: Array.from((main?.querySelectorAll('p') ?? [])).some(node => !!node.textContent?.trim()),
    features: Array.from((features?.querySelectorAll('li') ?? [])).filter(node => !!node.textContent?.trim()).length >= 2,
    action: tree.querySelectorAll('#features').length === 1 && Array.from(tree.querySelectorAll('a[href="#features"]')).some(node => !!node.textContent?.trim()),
    spacing, layout, mobile: viewport && mobileRule,
  })
}

const examples: Record<Rule, string> = {
  heading: '<main><h1>Club news</h1></main>',
  intro: '<p>Meet local learners.</p>',
  features: '<ul><li>Workshop</li><li>Book swap</li></ul>',
  action: '<a href="#details">See details</a> targets <section id="details">…</section>.',
  spacing: '.card { padding: 1rem; }',
  layout: '.cards { display: grid; }',
  mobile: '@media (max-width: 40rem) { .cards { display: block; } }',
}
export function hintsFor(rule: Rule) {
  return [
    ['Concept', rule === 'mobile' ? 'A viewport setting gives mobile browsers a device-width page; a breakpoint changes the presentation at a width.' : 'Start with this requirement: ' + pilotRules[rule][0] + '.'],
    ['Locate the issue', pilotRules[rule][1]],
    ['Plan the fix', 'Change only the part named above, save the file in your editor, then compare the next check with your first attempt.'],
    ['Small example', examples[rule] + ' Use this as a pattern, not a complete project.'],
  ] as const
}
