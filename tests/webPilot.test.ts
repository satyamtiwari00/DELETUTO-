import { describe, expect, it } from 'vitest'
import { assessSignals, CODE_LIMIT, nextHistory, readPilotData, readPilotInput, webTasks } from '../src/lib/webPilot'

const capstone = webTasks.at(-1)!
const input = { html: '<h1>My project</h1>', css: '', url: '' }
const at = '2026-12-12T02:45:00.000Z'

describe('Web Development Pilot', () => {
  it('has five practice challenges and one landing-page capstone', () => {
    expect(webTasks.map(task => task.id)).toEqual(['structure', 'call-to-action', 'spacing', 'layout', 'responsive', 'landing-page'])
  })
  it('requires critical criteria even at 90 points', () => {
    const all = { heading: true, intro: true, features: true, action: true, spacing: true, layout: true, mobile: true }
    expect(assessSignals(capstone, all)).toMatchObject({ score: 100, passed: true })
    expect(assessSignals(capstone, { ...all, mobile: false })).toMatchObject({ score: 90, passed: false })
    expect(assessSignals(capstone, { ...all, intro: false, spacing: false, layout: false })).toMatchObject({ score: 70, passed: true })
  })
  it('accepts bounded code and only optional HTTPS URLs without credentials', () => {
    expect(readPilotInput({ ...input, url: ' https://example.com/page ' })).toEqual({ ...input, url: 'https://example.com/page' })
    for (const url of ['javascript:alert(1)', 'http://example.com', 'https://name:token@example.com', 'not-a-link']) {
      expect(readPilotInput({ ...input, url })).toBeNull()
    }
    expect(readPilotInput({ ...input, html: 'x'.repeat(CODE_LIMIT + 1) })).toBeNull()
  })
  it('preserves the first attempt and retains only the latest revision', () => {
    const first = nextHistory(undefined, input, at)
    const next = nextHistory(first, { ...input, css: 'p { padding: 10px; }' }, at)
    expect(next.first).toBe(first.first)
    expect(next.latest.css).toContain('padding')
    expect(next.count).toBe(2)
    expect(readPilotData(JSON.stringify({ 'landing-page': next, other: 1 }))).toEqual({ 'landing-page': next })
  })
})
