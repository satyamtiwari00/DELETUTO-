import { describe, expect, it } from 'vitest'
import { decodeSnapshot, importMissingAttempts } from '../src/lib/pilotSync'
import { nextHistory } from '../src/lib/webPilot'

function record(label: string) {
  return nextHistory(undefined, { html: '<h1>' + label + '</h1>', css: '', url: '' }, '2026-12-21T12:00:00.000Z')
}

describe('pilot cloud snapshots', () => {
  it('represents a new account without local browser work', () => {
    expect(decodeSnapshot(null)).toEqual({ revision: 0, data: {} })
  })
  it('preserves first, latest and count on round trip', () => {
    const first = record('First')
    const combined = nextHistory(first, { html: '<h1>Second</h1>', css: '', url: '' }, '2026-12-21T12:10:00Z')
    expect(decodeSnapshot({ revision: 2, data: { structure: combined } })).toEqual({ revision: 2, data: { structure: combined } })
  })
  it('refuses invalid records before replacing any UI state', () => {
    expect(() => decodeSnapshot({ revision: 1, data: { structure: false } })).toThrow()
    expect(() => decodeSnapshot({ revision: 0, data: {} })).toThrow()
  })
  it('copies missing records only and does not mutate either store', () => {
    const cloud = { structure: record('Cloud') }
    const local = { structure: record('Guest'), spacing: record('Spacing') }
    const result = importMissingAttempts(cloud, local)
    expect(result).toEqual({ count: 1, data: { structure: cloud.structure, spacing: local.spacing } })
    expect(local.structure.latest.html).toContain('Guest')
    expect(Object.keys(cloud)).toEqual(['structure'])
  })
})
