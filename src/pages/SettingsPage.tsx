import { PILOT_KEY } from '../lib/webPilot'
import { WorkspaceRecovery } from '../components/WorkspaceRecovery'
import { clearEvidence } from '../lib/localEvidence'
import { useState } from 'react'
import { useApp } from '../store/AppStore'
import { Button, Card, ConfirmDialog, Field, PageHeader, TextInput } from '../components/ui'
import { useToast } from '../components/Toast'

export default function SettingsPage() {
  const { state, updateSettings, resetAll, exportJson } = useApp()
  const { settings } = state
  const toast = useToast()
  const [confirm, setConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(false)

  async function deleteAll() {
    if (deleting) return
    setDeleting(true)
    try {
      await clearEvidence()
      localStorage.removeItem(PILOT_KEY)
      resetAll()
      toast('All data deleted')
    } catch {
      setDeleteError(true)
    } finally {
      setConfirm(false)
      setDeleting(false)
    }
  }

  function download() {
    const blob = new Blob([exportJson()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `doloop-data-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <PageHeader title="Settings" subtitle="Your progress is stored in this browser. Mentor questions and requests for AI feedback send text to the mentor service." />
      <div className="max-w-2xl space-y-6">
        <Card className="space-y-6 p-6" as="section">
          <h2 className="text-base">Profile</h2>
          <Field label="Display name" hint="Shown on your overview and portfolio.">
            {(f) => <TextInput {...f} aria-describedby={f.describedBy} maxLength={60} value={settings.displayName} onChange={(e) => updateSettings({ displayName: e.target.value })} />}
          </Field>
        </Card>

        <Card className="p-6" as="section">
          <h2 className="mb-3 text-base">Mentor preferences</h2>
          <label className="flex cursor-pointer gap-3">
            <input type="checkbox" className="mt-1 size-4 accent-accent" checked={settings.demoMode} onChange={(e) => updateSettings({ demoMode: e.target.checked })} />
            <span><span className="block text-text">Demo mode</span><span className="block text-sm text-text-2">Replies come from fixed local guidance, not an AI model, and are labelled as demo.</span></span>
          </label>
        </Card>

        <Card className="p-6" as="section">
          <h2 className="mb-1 text-base">Your data</h2>
          <p className="mb-4 text-sm text-text-2">Progress, notes, submissions and mentor chats live in this browser's local storage. Clearing site data removes them, so export a copy now and then.</p>
          <p className="mb-4 text-sm text-text-2">The data export does not include pilot attempts or evidence files. Download them separately from your project first.</p>
          {deleteError && <p role="alert" className="mb-4 text-sm text-bad">Evidence files could not be deleted. Your other data was not removed.</p>}
          <div className="flex flex-wrap gap-3">
            <Button onClick={download}>Export data (JSON)</Button>
            <Button variant="danger" disabled={deleting} onClick={() => { setDeleteError(false); setConfirm(true) }}>Delete all data</Button>
          </div>
          <WorkspaceRecovery />
        </Card>

        <p className="text-[13px] leading-5 text-text-3">DOLOOP evaluations are practice feedback against a visible rubric. They are not official certification.</p>
      </div>
      <ConfirmDialog open={confirm} danger title="Delete all DOLOOP data?" confirmLabel="Delete everything"
        body="This removes your progress, notes, submissions, portfolio, pilot attempts, evidence files and mentor chats from this browser. Download the evidence files separately before deleting."
        onCancel={() => setConfirm(false)} onConfirm={() => void deleteAll()} />
    </>
  )
}
