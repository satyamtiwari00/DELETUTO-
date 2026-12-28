import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
const source = readFileSync('public/analytics.js', 'utf8')
function setup(id = 'G-TEST123', stored = '') {
  const scripts: any[] = [], elements: any[] = [], events: Record<string, () => void> = {}
  let canonical: any = { href: 'https://deletuto.pages.dev/' }
  const location = { origin: 'https://deletuto.pages.dev', hostname: 'deletuto.pages.dev', pathname: '/', search: '?private=test', hash: '#draft' }
  const element = (tag: string) => {
    const el: any = { tag, dataset: {}, listeners: {}, setAttribute() {}, append() {}, focus() {},
      addEventListener(event: string, fn: () => void) { el.listeners[event] = fn } }
    elements.push(el); return el
  }
  const document = { currentScript: { dataset: { measurementId: id } }, title: 'DELETUTO', referrer: 'https://example.com/private?token=secret',
    cookie: '', querySelector: () => canonical, createElement: element,
    head: { append: (el: any) => scripts.push(el) }, body: { append() {} } }
  const window: any = { addEventListener: (name: string, fn: () => void) => { events[name] = fn } }
  runInNewContext(source, { window, document, location, URL, Date, encodeURIComponent,
    localStorage: { getItem: () => stored, setItem() {} } })
  return { scripts, elements, window, location, events, setCanonical: (value: any) => { canonical = value },
    click: (label: string) => elements.find(el=>el.textContent===label).listeners.click() }
}
describe('optional analytics', () => {
  it('does not load Google before opt-in or when the ID is absent', () => {
    expect(setup().scripts).toHaveLength(0)
    expect(setup('').elements).toHaveLength(0)
    expect(setup('not-an-id').elements).toHaveLength(0)
    expect(setup('G-TEST123','denied').scripts).toHaveLength(0)
  })
  it('sends one public page view without query, fragment or full referrer', () => {
    const app = setup()
    app.click('Allow analytics')
    expect(app.scripts).toHaveLength(1)
    const event = Array.from(app.window.dataLayer.at(-1)) as any[]
    expect(event[0]).toBe('event')
    expect(event[2].page_location).toBe('https://deletuto.pages.dev/')
    expect(event[2].page_referrer).toBe('https://example.com')
    app.events['deletuto:pageview']()
    expect(app.window.dataLayer).toHaveLength(3)
  })
  it('excludes private routes and stops future events after withdrawal', () => {
    const app = setup('G-TEST123','granted')
    app.location.pathname = '/workspace/clear-action-email'
    app.setCanonical(null)
    app.events['deletuto:pageview']()
    expect(app.window.dataLayer).toHaveLength(3)
    expect(app.window['ga-disable-G-TEST123']).toBe(true)
    app.click('Analytics preferences')
    app.click('No thanks')
    app.location.pathname = '/web-pilot'
    app.setCanonical({ href: 'https://deletuto.pages.dev/web-pilot' })
    app.events['deletuto:pageview']()
    expect(app.window.dataLayer).toHaveLength(3)
    expect(app.window['ga-disable-G-TEST123']).toBe(true)
  })
})
