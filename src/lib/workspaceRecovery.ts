import { getChallenge } from '../data'
import type { Progress } from '../types'
import { readStitchSource, type StitchSource } from './StitchPractice'

export const MAX_BACKUP_BYTES = 2 * 1024 * 1024
const MAX_CHALLENGES = 200
type Candidate = { id: string; notes: string; stepsDone: string[]; practiceSource?: StitchSource }
export type WorkspaceRecovery = { records: Candidate[]; skipped: number }
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

export function readWorkspaceRecovery(text: string): WorkspaceRecovery {
  if (new TextEncoder().encode(text).length > MAX_BACKUP_BYTES) throw new Error('This file is over the 2 MiB limit.')
  let root: unknown
  try { root = JSON.parse(text) } catch { throw new Error('Choose a valid DELETUTO JSON export.') }
  if (!object(root) || root.v !== 1 || !object(root.progress)) throw new Error('Choose a version 1 DELETUTO JSON export.')
  const projects = Object.entries(root.progress)
  if (projects.length > MAX_CHALLENGES) throw new Error('This file lists too many workspaces.')
  const records: Candidate[] = []
  let skipped = 0
  for (const [id, raw] of projects) {
    const challenge = getChallenge(id)
    if (!challenge || !object(raw) || raw.challengeId !== id || typeof raw.notes !== 'string' || raw.notes.length > 8000 ||
        !Array.isArray(raw.stepsDone) || raw.stepsDone.length > 200 || raw.stepsDone.some(s => typeof s !== 'string')) {
      skipped++
      continue
    }
    const steps = new Set(raw.stepsDone)
    const stepsDone = challenge.steps.filter(step => steps.has(step.id)).map(step => step.id)
    const practiceSource = object(raw.draft) ? readStitchSource(raw.draft.practiceSource) : undefined
    if (!raw.notes.trim() && !stepsDone.length && !practiceSource?.html && !practiceSource?.css) { skipped++; continue }
    records.push({ id, notes: raw.notes, stepsDone, ...(practiceSource ? { practiceSource } : {}) })
  }
  return { records, skipped }
}

export function planRecovery(progress: Record<string, Progress>, recovery: WorkspaceRecovery) {
  return {
    add: recovery.records.filter(record => !Object.hasOwn(progress, record.id)),
    existing: recovery.records.filter(record => Object.hasOwn(progress, record.id)).length,
  }
}

export function applyWorkspaceRecovery(progress: Record<string, Progress>, recovery: WorkspaceRecovery, at: string) {
  const { add } = planRecovery(progress, recovery)
  const next = { ...progress }
  for (const record of add) {
    next[record.id] = {
      challengeId: record.id, status: 'in_progress', startedAt: at, updatedAt: at,
      notes: record.notes, stepsDone: record.stepsDone, hintsRevealed: 0,
      ...(record.practiceSource ? { draft: { practiceSource: record.practiceSource } } : {}),
      submissions: [], evaluations: {}, visibility: 'private', events: [{ type: 'started', at }],
    }
  }
  return { progress: next, count: add.length }
}

// Dry-run the same recovery path in memory without touching browser storage.
export function verifyWorkspaceBackup(text: string) {
  const backup = readWorkspaceRecovery(text)
  const restored = applyWorkspaceRecovery({}, backup, new Date().toISOString())
  for (const record of backup.records) {
    const copy = restored.progress[record.id]
    if (!copy || copy.notes !== record.notes ||
        JSON.stringify(copy.stepsDone) !== JSON.stringify(record.stepsDone) ||
        copy.draft?.practiceSource?.html !== record.practiceSource?.html ||
        copy.draft?.practiceSource?.css !== record.practiceSource?.css) {
      throw new Error('This workspace could not be recovered. Keep your original data.')
    }
  }
  return backup
}
