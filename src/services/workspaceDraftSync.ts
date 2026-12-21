import { readWorkspaceSnapshot, type CloudWorkspaceDraft, type WorkspaceSnapshot } from '../lib/workspaceDraftSync'
import { doloopAuth } from './doloopAuth'

export class WorkspaceSyncConflict extends Error {}

const columns = 'user_id,challenge_id,snapshot,revision,updated_at'

function client() {
  if (!doloopAuth) throw new Error('Cloud unavailable')
  return doloopAuth
}

async function requireOwner(owner: string) {
  const { data, error } = await client().auth.getSession()
  if (error || data.session?.user.id !== owner) throw new Error('Account changed')
}

type WorkspaceRow = Record<string, unknown>

function readRow(row: WorkspaceRow, owner: string, id: string): CloudWorkspaceDraft {
  const snapshot = readWorkspaceSnapshot(row.snapshot, id)
  if (!snapshot || row.user_id !== owner || row.challenge_id !== id ||
      typeof row.revision !== 'number' || !Number.isSafeInteger(row.revision) || row.revision < 1 ||
      typeof row.updated_at !== 'string' || !Number.isFinite(Date.parse(row.updated_at))) throw new Error('Invalid cloud draft')
  return { snapshot, revision: row.revision, updatedAt: row.updated_at }
}

export async function readCloudWorkspaceDraft(owner: string, id: string, signal: AbortSignal) {
  await requireOwner(owner)
  signal.throwIfAborted()
  const { data, error } = await client().from('workspace_drafts').select(columns)
    .eq('user_id', owner).eq('challenge_id', id).abortSignal(signal).maybeSingle()
  if (error) throw error
  await requireOwner(owner)
  signal.throwIfAborted()
  return data ? readRow(data, owner, id) : null
}

export async function writeCloudWorkspaceDraft(
  owner: string, id: string, snapshot: WorkspaceSnapshot, revision: number | null, signal: AbortSignal,
) {
  await requireOwner(owner)
  signal.throwIfAborted()
  const query = revision === null
    ? client().from('workspace_drafts').insert({ user_id: owner, challenge_id: id, snapshot })
    : client().from('workspace_drafts').update({ snapshot })
      .eq('user_id', owner).eq('challenge_id', id).eq('revision', revision)
  const { data, error } = await query.select(columns).abortSignal(signal).maybeSingle()
  if (error?.code === '23505' || (!error && !data)) throw new WorkspaceSyncConflict()
  if (error) throw error
  await requireOwner(owner)
  signal.throwIfAborted()
  return readRow(data!, owner, id)
}
