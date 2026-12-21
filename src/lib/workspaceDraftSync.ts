import { getChallenge } from '../data'
import { readStitchSource, type StitchSource } from './StitchPractice'
import type { Progress } from '../types'

export type WorkspaceSnapshot = { version: 1; notes: string; stepsDone: string[]; practiceSource: StitchSource | null }
export type CloudWorkspaceDraft = { snapshot: WorkspaceSnapshot; revision: number; updatedAt: string }

const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export function readWorkspaceSnapshot(value: unknown, challengeId: string): WorkspaceSnapshot | null {
  if (!object(value) || !getChallenge(challengeId) || value.version !== 1 ||
      typeof value.notes !== 'string' || value.notes.length > 8000 ||
      !Array.isArray(value.stepsDone) || value.stepsDone.length > 200 ||
      value.stepsDone.some(x => typeof x !== 'string')) return null
  const expected = getChallenge(challengeId)!.steps.map(x => x.id)
  const done = new Set(value.stepsDone)
  const source = value.practiceSource === null ? null : readStitchSource(value.practiceSource)
  if (source === undefined) return null
  return { version: 1, notes: value.notes, stepsDone: expected.filter(x => done.has(x)), practiceSource: source }
}

export function localWorkspaceSnapshot(progress: Progress | undefined, challengeId: string) {
  return readWorkspaceSnapshot({
    version: 1,
    notes: progress?.notes ?? '',
    stepsDone: progress?.stepsDone ?? [],
    practiceSource: progress?.draft?.practiceSource ?? null,
  }, challengeId)
}

export function sameWorkspaceSnapshot(a: WorkspaceSnapshot | null, b: WorkspaceSnapshot | null) {
  return JSON.stringify(a) === JSON.stringify(b)
}

export function hasWorkspaceText(snapshot: WorkspaceSnapshot | null) {
  return Boolean(snapshot && (snapshot.notes || snapshot.stepsDone.length || snapshot.practiceSource))
}

export function canUseWorkspaceCloud(progress: Progress | undefined, owner: string) {
  return (!progress || ['in_progress', 'revision'].includes(progress.status)) &&
    (!progress?.workspaceCloudOwner || progress.workspaceCloudOwner === owner)
}

export function applyCloudWorkspaceDraft(
  progress: Progress | undefined,
  id: string,
  owner: string,
  draft: WorkspaceSnapshot,
  expected: WorkspaceSnapshot | null,
  at: string,
): Progress | null {
  const before = localWorkspaceSnapshot(progress, id)
  const after = readWorkspaceSnapshot(draft, id)
  if (!before || !after || !canUseWorkspaceCloud(progress, owner) || !sameWorkspaceSnapshot(before, expected)) return null
  const base: Progress = progress ?? {
    challengeId: id, status: 'in_progress', startedAt: at, updatedAt: at, stepsDone: [], notes: '',
    hintsRevealed: 0, submissions: [], evaluations: {}, visibility: 'private', events: [{ type: 'started', at }],
  }
  return {
    ...base, updatedAt: at, workspaceCloudOwner: owner,
    workspaceCloudAppliedAt: sameWorkspaceSnapshot(before, after) ? base.workspaceCloudAppliedAt : at,
    notes: after.notes, stepsDone: after.stepsDone,
    draft: { ...base.draft, practiceSource: after.practiceSource ?? undefined },
  }
}
