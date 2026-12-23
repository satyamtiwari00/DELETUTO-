import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { doloopAuth } from '../services/doloopAuth'
import { readCloudWorkspaceDraft, WorkspaceSyncConflict, writeCloudWorkspaceDraft } from '../services/workspaceDraftSync'
import { canUseWorkspaceCloud, hasWorkspaceText, localWorkspaceSnapshot, sameWorkspaceSnapshot, type CloudWorkspaceDraft, type WorkspaceSnapshot } from '../lib/workspaceDraftSync'
import { useApp } from '../store/AppStore'
import type { Progress } from '../types'
import { Button, Card, ConfirmDialog } from './ui'

type Comparison = { cloud: CloudWorkspaceDraft | null; local: WorkspaceSnapshot | null }
type Direction = 'upload' | 'download'

// No API reads or writes happen until a learner opens this panel and checks their cloud copy.
export function WorkspaceDraftSync({ challengeId, progress }: { challengeId: string; progress?: Progress }) {
  const { applyCloudDraft, storageIssue } = useApp()
  const owner = useRef<string | null>(null)
  const running = useRef<AbortController | null>(null)
  const [account, setAccount] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [comparison, setComparison] = useState<Comparison | null>(null)
  const [confirm, setConfirm] = useState<Direction | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const local = localWorkspaceSnapshot(progress, challengeId)

  useEffect(() => {
    if (!doloopAuth) return
    const { data } = doloopAuth.auth.onAuthStateChange((_event, session) => {
      const next = session?.user.id ?? null
      if (next === owner.current) return
      owner.current = next
      running.current?.abort()
      running.current = null
      setAccount(next)
      setBusy(false)
      setConfirm(null)
      setComparison(null)
      setMessage('')
      setError('')
    })
    return () => {
      owner.current = null
      running.current?.abort()
      data.subscription.unsubscribe()
    }
  }, [])

  async function run(operation: (id: string, signal: AbortSignal) => Promise<void>) {
    const id = account
    if (!id || owner.current !== id || running.current) return
    const controller = new AbortController()
    running.current = controller
    setBusy(true); setError(''); setMessage('')
    const timer = setTimeout(() => {
      if (running.current !== controller) return
      controller.abort()
      setComparison(null)
      setError('Sync timed out. Check the cloud copy again before saving. Your local work is unchanged.')
      running.current = null
      setBusy(false)
    }, 20000)
    try { await operation(id, controller.signal) }
    catch (e) {
      if (controller.signal.aborted || owner.current !== id) return
      if (e instanceof WorkspaceSyncConflict) {
        setComparison(null)
        setError('The cloud copy changed on another device. Check it again before choosing what to keep.')
      } else if (typeof e === 'object' && e && 'code' in e && e.code === '42501') {
        setError('Cloud access was denied. Check your account in Settings. Your local draft is unchanged.')
      } else {
        setError('Could not reach your cloud draft. Your browser work was not replaced. Check your connection and try again.')
      }
    } finally {
      clearTimeout(timer)
      if (running.current === controller) { running.current = null; setBusy(false) }
    }
  }

  function compare() {
    setComparison(null)
    void run(async (id, signal) => {
      const cloud = await readCloudWorkspaceDraft(id, challengeId, signal)
      if (!signal.aborted && id === owner.current) setComparison({ cloud, local })
    })
  }

  function transfer(direction: Direction) {
    setConfirm(null)
    if (!comparison || !account || !canUseWorkspaceCloud(progress, account) || !sameWorkspaceSnapshot(local, comparison.local)) {
      setComparison(null)
      setError('The browser draft changed. Check both copies again.')
      return
    }
    const prior = comparison
    void run(async (id, signal) => {
      if (direction === 'upload' && local) {
        const cloud = await writeCloudWorkspaceDraft(id, challengeId, local, prior.cloud?.revision ?? null, signal)
        if (signal.aborted || id !== owner.current) return
        // Also binds the uploaded snapshot to this account in this browser, if it has not changed.
        applyCloudDraft(challengeId, id, cloud.snapshot, prior.local)
        setComparison({ cloud, local })
        setMessage('Cloud draft saved. Open this challenge on your other device and check the cloud copy.')
      } else if (prior.cloud) {
        const cloud = await readCloudWorkspaceDraft(id, challengeId, signal)
        if (signal.aborted || id !== owner.current) return
        if (!cloud || cloud.revision !== prior.cloud.revision) throw new WorkspaceSyncConflict()
        if (!applyCloudDraft(challengeId, id, cloud.snapshot, prior.local)) {
          setComparison(null)
          setError('The browser draft changed or could not be saved. No copy was applied. Check again before replacing it.')
          return
        }
        setComparison({ cloud, local: cloud.snapshot })
        setMessage('Cloud draft copied to this browser.')
      }
    })
  }

  if (!doloopAuth) return <Card as="section" className="my-4 p-4">
    <h2 className="text-sm font-semibold">Workspace draft sync</h2>
    <p role="status">Cloud sync is unavailable here. Your draft stays in this browser. Reload to retry.</p>
  </Card>
  const allowed = account && canUseWorkspaceCloud(progress, account)
  const stale = comparison && !sameWorkspaceSnapshot(comparison.local, local)
  const match = comparison?.cloud && sameWorkspaceSnapshot(comparison.cloud.snapshot, local)
  return <Card as="section" className="my-4 space-y-2 p-4">
    <h2 className="text-sm font-semibold">Workspace draft sync</h2>
    <p className="text-sm text-text-2">Sync is manual. Copy working notes, checked steps and HTML/CSS drafts between browsers. Attachments, chats, submissions and scores stay in this browser.</p>
    {!account && <Link className="inline-flex min-h-10 items-center text-sm text-accent hover:underline" to={`/account?workspace=${encodeURIComponent(challengeId)}`}>Sign in to sync</Link>}
    {account && !allowed && <p className="text-sm text-text-2">{progress?.workspaceCloudOwner && progress.workspaceCloudOwner !== account
      ? 'This browser draft is linked to a different account; it cannot be synced to this account.'
      : 'Sync is available while a draft is in progress or being revised.'}</p>}
    {allowed && <>
      <p className="text-sm text-text-2">Signed in. Check the cloud copy first, then choose which version to keep.</p>
      <Button type="button" size="sm" onClick={compare} disabled={busy}>Check cloud draft</Button>
      {busy && <p role="status" className="text-sm text-text-2">Contacting your workspace…</p>}
      {comparison && <div className="space-y-2">
        <p className="text-sm text-text-2">{comparison.cloud
          ? `Cloud revision ${comparison.cloud.revision} · ${new Date(comparison.cloud.updatedAt).toLocaleString()}`
          : 'No cloud copy for this challenge yet.'}</p>
        {stale && <p className="text-sm text-text-2">Browser changes detected. Check again to refresh the comparison.</p>}
        {!stale && match && !message && <p className="text-sm text-text-2">Both copies match.</p>}
        {!stale && !match && <div className="flex flex-wrap gap-2">
          {(hasWorkspaceText(local) || (progress && comparison.cloud)) && <Button size="sm" disabled={busy} onClick={() => setConfirm('upload')}>Save this browser to cloud</Button>}
          {comparison.cloud && <Button size="sm" disabled={busy || Boolean(storageIssue)} onClick={() => setConfirm('download')}>Use cloud copy here</Button>}
        </div>}
      </div>}
    </>}
    {message && <p role="status" className="text-sm text-text-2">{message}</p>}
    {error && <p role="alert" className="text-sm text-warn">{error}</p>}
    {confirm && <ConfirmDialog open title={confirm === 'upload' ? 'Save browser draft to your account?' : 'Use the cloud draft in this browser?'}
      body={confirm === 'upload'
        ? 'Only these working fields will be uploaded. Continue only if this draft belongs to you. This replaces the checked cloud copy, if there is one.'
        : <>This replaces this browser’s current notes, checked steps and HTML/CSS draft if they differ. Export your current data in <Link className="underline" to="/settings#your-data">Settings</Link> first if you need to keep both. Do not copy account data onto a shared browser.</>}
      confirmLabel={confirm === 'upload' ? 'Save to cloud' : 'Use cloud copy'}
      onCancel={() => setConfirm(null)} onConfirm={() => transfer(confirm)} />}
  </Card>
}
