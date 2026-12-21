import { describe, expect, it } from 'vitest'
import { applyCloudWorkspaceDraft, canUseWorkspaceCloud, hasWorkspaceText, localWorkspaceSnapshot, readWorkspaceSnapshot, sameWorkspaceSnapshot } from '../src/lib/workspaceDraftSync'
import { getChallenge } from '../src/data'

const id = 'accessible-navigation-drawer'
const owner = 'alice'
const at = '2026-12-21T00:00:00Z'
const empty = localWorkspaceSnapshot(undefined, id)
const step = getChallenge(id)!.steps[0].id
const sample = { version: 1 as const, notes: 'note', stepsDone: [step], practiceSource: { html: '<h1>Menu</h1>', css: 'h1{color:red}' } }

describe('workspace draft sync envelope', () => {
  it('serializes only approved working fields and filters bogus steps', () => {
    expect(readWorkspaceSnapshot({ ...sample, stepsDone: ['invalid', step, step], chats: ['private'], submitted: 'private' }, id)).toEqual(sample)
    expect(readWorkspaceSnapshot({ ...sample, notes: 'z'.repeat(8001) }, id)).toBeNull()
    expect(readWorkspaceSnapshot({ ...sample, practiceSource: { html: 'z'.repeat(12001), css: '' } }, id)).toBeNull()
    expect(readWorkspaceSnapshot(sample, '__proto__')).toBeNull()
  })

  it('restores a new private workspace, not submissions, evaluations, or evidence', () => {
    const p = applyCloudWorkspaceDraft(undefined, id, owner, sample, empty, at)!
    expect(p.notes).toBe('note')
    expect(p.workspaceCloudOwner).toBe(owner)
    expect(p.visibility).toBe('private')
    expect(p.status).toBe('in_progress')
    expect(p.submissions).toEqual([])
    expect(localWorkspaceSnapshot(p, id)).toEqual(sample)
    expect(hasWorkspaceText(empty)).toBe(false)
    expect(hasWorkspaceText(sample)).toBe(true)
  })

  it('does not replace a changed draft, a locked record, or another account draft', () => {
    const p = applyCloudWorkspaceDraft(undefined, id, owner, sample, empty, at)!
    expect(applyCloudWorkspaceDraft({ ...p, notes: 'recent edit' }, id, owner, sample, sample, at)).toBeNull()
    expect(applyCloudWorkspaceDraft(p, id, 'bob', sample, sample, at)).toBeNull()
    expect(canUseWorkspaceCloud({ ...p, status: 'completed' }, owner)).toBe(false)
    expect(canUseWorkspaceCloud({ ...p, status: 'submitted' }, owner)).toBe(false)
  })

  it('copies only the three working fields and can represent cleared editor text', () => {
    const p = applyCloudWorkspaceDraft(undefined, id, owner, sample, empty, at)!
    const pending = { ...p, draft: { ...p.draft, evidence: 'private text' }, hintsRevealed: 1, visibility: 'portfolio' as const }
    const next = applyCloudWorkspaceDraft(pending, id, owner, empty!, sample, at)!
    expect(next.draft?.evidence).toBe('private text')
    expect(next.draft?.practiceSource).toBeUndefined()
    expect(next.hintsRevealed).toBe(1)
    expect(next.visibility).toBe('portfolio')
    expect(sameWorkspaceSnapshot(localWorkspaceSnapshot(next, id), empty)).toBe(true)
  })
})
