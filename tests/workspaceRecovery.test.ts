import { describe, expect, it } from 'vitest'
import { getChallenge } from '../src/data'
import { applyWorkspaceRecovery, MAX_BACKUP_BYTES, planRecovery, verifyWorkspaceBackup, readWorkspaceRecovery } from '../src/lib/workspaceRecovery'
import type { Progress } from '../src/types'

const id = 'study-checklist-web'
const step = getChallenge(id)!.steps[0].id
const source = { challengeId: id, stepsDone: [step, step, 'removed'], notes: '  Notes stay as written. हिन्दी  ', status: 'completed', submissions: ['never import'], draft: { url: 'ignore' } }
const backup = () => readWorkspaceRecovery(JSON.stringify({ v: 1, progress: { [id]: source, '__other': { notes: 'not used' } } }))

describe('local workspace recovery', () => {
  it('rejects invalid JSON, incompatible shape, arrays, and oversized strings', () => {
    for (const text of ['not JSON', '{"v":2,"progress":{}}', '{"v":1,"progress":[]}', 'x'.repeat(MAX_BACKUP_BYTES + 1)]) {
      expect(() => readWorkspaceRecovery(text)).toThrow()
    }
  })
  it('keeps learner text verbatim and accepts only current, unique steps', () => {
    expect(backup()).toEqual({ records: [{ id, notes: source.notes, stepsDone: [step] }], skipped: 1 })
  })
  it('skips invalid and empty entries', () => {
    for (const bad of [{ ...source, challengeId: 'different' }, { ...source, notes: '', stepsDone: [] },
      { ...source, stepsDone: [8] }, { ...source, notes: 'x'.repeat(8001) }]) {
      expect(readWorkspaceRecovery(JSON.stringify({ v: 1, progress: { [id]: bad } }))).toEqual({ records: [], skipped: 1 })
    }
  })
  it('never replaces an existing workspace or restores private history as a submission', () => {
    const at = '2026-12-11T21:45:00.000Z'
    const recovered = applyWorkspaceRecovery({}, backup(), at)
    expect(recovered.count).toBe(1)
    const result = recovered.progress[id]
    expect(result).toMatchObject({ status: 'in_progress', visibility: 'private', startedAt: at, updatedAt: at,
      notes: source.notes, stepsDone: [step], submissions: [], evaluations: {} })
    expect(result.draft).toBeUndefined()
    const existing = { [id]: { ...result, notes: 'Keep this one.' } as Progress }
    expect(planRecovery(existing, backup()).existing).toBe(1)
    const again = applyWorkspaceRecovery(existing, backup(), at)
    expect(again.count).toBe(0)
    expect(again.progress[id]).toBe(existing[id])
  })
})

it('checks a recovery in memory with notes, steps and code', () => {
  const practiceSource = { html: '<p>Test</p>', css: 'p{color:green}' }
  const file = JSON.stringify({ v: 1, progress: { [id]: { ...source, draft: { practiceSource } } } })
  expect(verifyWorkspaceBackup(file).records).toEqual([{ id, notes: source.notes, stepsDone: [step], practiceSource }])
})
