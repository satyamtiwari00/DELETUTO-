import { describe, expect, it } from 'vitest'
import { getChallenge } from '../src/data'
import { readStitchSource, STITCH_SOURCE_LIMIT, stitchChanges, stitchSourceText } from '../src/lib/StitchPractice'
import { applyWorkspaceRecovery, readWorkspaceRecovery } from '../src/lib/workspaceRecovery'
import type { Submission } from '../src/types'

const html = '<main><h1>Plan</h1></main>'
const base: Submission = {
  id: 'first', version: 1, explanation: 'Built a laptop-ready check list.', evidence: 'Example check.', url: '',
  aiUse: { used: false, how: '', tools: '' }, deliverablesDone: [], selfScores: {}, submittedAt: '2026-12-20T12:00:00.000Z',
}

describe('Stitch practice proofs', () => {
  it('keeps source bounded and prints only actual saved source', () => {
    expect(readStitchSource({ html, css: '' })).toEqual({ html, css: '' })
    expect(readStitchSource({ html: 'x'.repeat(STITCH_SOURCE_LIMIT + 1), css: '' })).toBeUndefined()
    expect(stitchSourceText(base)).toBe(base.explanation)
    const revised = { ...base, id: 'next', version: 2, practiceSource: { html, css: 'main{padding:1rem}' }, deliverablesDone: ['artifact'] }
    expect(stitchSourceText(revised)).toContain(html)
    expect(stitchChanges(base, revised)).toEqual(['HTML draft changed.', 'CSS draft changed.', 'Reported 1 additional deliverable complete.'])
    expect(stitchChanges(base, base)).toEqual([])
  })

  it('recovers a saved local code draft only into a new workspace', () => {
    const id = 'study-checklist-web'
    const raw = { v: 1, progress: { [id]: { challengeId: id, notes: '', stepsDone: [], draft: { practiceSource: { html, css: '' } } } } }
    const recovery = readWorkspaceRecovery(JSON.stringify(raw))
    const result = applyWorkspaceRecovery({}, recovery, base.submittedAt)
    expect(result.count).toBe(1)
    expect(result.progress[id].draft?.practiceSource?.html).toBe(html)
    expect(applyWorkspaceRecovery(result.progress, recovery, base.submittedAt).count).toBe(0)
  })

  it('exposes the actual drawer challenge and criterion weights', () => {
    const drawer = getChallenge('accessible-navigation-drawer')
    expect(drawer?.title).toBe('Accessible Navigation Drawer')
    expect(drawer?.criteria.reduce((sum, criterion) => sum + criterion.weight, 0)).toBe(100)
    expect(drawer?.deliverables.length).toBeGreaterThan(1)
  })
})
