import { useEffect, useRef, useState } from 'react'
import { useApp } from '../store/AppStore'
import { MAX_BACKUP_BYTES, planRecovery, verifyWorkspaceBackup, type WorkspaceRecovery as Recovery } from '../lib/workspaceRecovery'
import { getChallenge } from '../data'
import { Button } from './ui'

export function WorkspaceRecovery() {
  const { state, restoreWorkspaces } = useApp()
  const [backup, setBackup] = useState<Recovery | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const request = useRef(0)
  useEffect(() => () => { request.current++ }, [])
  const plan = backup && planRecovery(state.progress, backup)

  async function read(file?: File) {
    const id = ++request.current
    setBackup(null)
    setNotice('')
    setError('')
    setBusy(!!file)
    if (!file) return
    try {
      if (file.size > MAX_BACKUP_BYTES) throw new Error('This file is over the 2 MiB limit.')
      const parsed = verifyWorkspaceBackup(await file.text())
      if (request.current === id) setBackup(parsed)
    } catch (e) {
      if (request.current === id) setError(e instanceof Error ? e.message : 'The backup could not be read.')
    } finally {
      if (request.current === id) setBusy(false)
    }
  }

  function apply() {
    if (!backup) return
    const result = restoreWorkspaces(backup)
    if (typeof result === 'string') { setError(result); return }
    setBackup(null)
    setError('')
    setNotice(result ? `Recovered ${result} ${result === 1 ? 'workspace' : 'workspaces'}. Existing work was not replaced.` : 'Nothing to recover. Existing work was not changed.')
  }

  return <section aria-labelledby="recovery-heading" className="mt-6 space-y-3 border-t border-ink-line pt-5">
    <h3 id="recovery-heading" className="text-base">Recover working notes and steps</h3>
    <p className="text-sm text-text-2">Choose a DELETUTO JSON export (up to 2 MiB). Preview before saving. Nothing is uploaded.</p>
    <p className="text-sm text-text-2">This recovers notes, steps and local HTML/CSS drafts into workspaces you have not started in this browser. It does not restore submission drafts, submitted versions, evaluations, journals, evidence files, mentor chats or preferences. Close other DELETUTO tabs before recovering.</p>
    <label className="block text-sm text-text">
      <span className="mb-2 block">Choose a backup file</span>
      <input type="file" accept=".json,application/json" className="block w-full min-w-0 max-w-full text-sm"
        onChange={e => { const file = e.currentTarget.files?.[0]; e.currentTarget.value = ''; void read(file) }} />
    </label>
    {busy && <p role="status" className="text-sm text-text-2">Reading this file…</p>}
    {error && <p role="alert" className="text-sm text-bad">{error}</p>}
    {notice && <p role="status" className="text-sm text-text-2">{notice}</p>}
    {plan && backup && <div className="space-y-3 rounded-card border border-ink-line p-3">
      <p className="text-sm text-text" role="status">Tested in memory ({backup.records.length} workspaces). Ready to recover: {plan.add.length}. Already in this browser: {plan.existing}. Unsupported, empty or invalid: {backup.skipped}.</p>
      {!!plan.add.length && <ul className="max-h-40 list-disc space-y-1 overflow-auto pl-5 text-sm text-text-2">
        {plan.add.map(record => <li key={record.id}>{getChallenge(record.id)?.title} · {record.stepsDone.length} checked {record.stepsDone.length === 1 ? 'step' : 'steps'}{record.notes.trim() ? ' · notes' : ''}{record.practiceSource ? ' · HTML/CSS draft' : ''}</li>)}
      </ul>}
      <div className="flex flex-wrap gap-2">
        {plan.add.length > 0 && <Button variant="primary" size="sm" onClick={apply}>Recover workspaces</Button>}
        <Button size="sm" onClick={() => { setBackup(null); setError('') }}>Cancel preview</Button>
      </div>
    </div>}
  </section>
}
