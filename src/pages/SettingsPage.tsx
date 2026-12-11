import { clearEvidence } from '../lib/localEvidence'
import { useState } from 'react'
import { useApp } from '../store/AppStore'
import { useMentorStatus } from '../lib/useMentorStatus'
import type { Language } from '../types'
import { Badge, Button, Card, ConfirmDialog, Field, PageHeader, TextInput } from '../components/ui'
import { useToast } from '../components/Toast'

export default function SettingsPage() {
  const { state, updateSettings, resetAll, exportJson } = useApp()
  const { settings } = state
  const { status, recheck } = useMentorStatus()
  const toast = useToast()
  const [confirm, setConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(false)

  async function deleteAll() {
    if (deleting) return
    setDeleting(true)
    try {
      await clearEvidence()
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

  const statusBadge =
    status === 'checking' ? <Badge>Checking</Badge>
    : status === 'live' ? <Badge tone="teal">Server key found</Badge>
    : status === 'unconfigured' ? <Badge tone="red">No server key</Badge>
    : <Badge tone="red">Endpoint unreachable</Badge>

  return (
    <>
      <PageHeader title="Settings" subtitle="Everything is stored in this browser. Nothing is sent anywhere except mentor questions you ask, which go through the server." />
      <div className="max-w-2xl space-y-6">
        <Card className="space-y-6 p-6" as="section">
          <h2 className="text-base">Profile</h2>
          <Field label="Display name" hint="Shown on your overview and portfolio.">
            {(f) => <TextInput {...f} aria-describedby={f.describedBy} maxLength={60} value={settings.displayName} onChange={(e) => updateSettings({ displayName: e.target.value })} />}
          </Field>
          <Field label="Mentor language" hint="Hinglish means Hindi written in English letters, mixed with English terms.">
            {(f) => (
              <select {...f} aria-describedby={f.describedBy} value={settings.language} onChange={(e) => updateSettings({ language: e.target.value as Language })} className="field h-10">
                <option value="auto">Match my message</option><option value="en">English</option><option value="hi">हिन्दी (Hindi)</option><option value="hinglish">Hinglish</option>
              </select>
            )}
          </Field>
        </Card>

        <Card className="p-6" as="section">
          <h2 className="mb-1 text-base">AI Mentor connection</h2>
          <p className="mb-4 text-sm text-text-2">The live mentor runs on the server and reads its key from the NVIDIA_NIM_API_KEY environment variable. The browser never sees the key. This check only asks the server whether a key is set, it does not test the key.</p>
          <div className="mb-5 flex flex-wrap items-center gap-3">{statusBadge}<Button size="sm" onClick={() => void recheck()}>Check again</Button></div>
          <label className="flex cursor-pointer gap-3">
            <input type="checkbox" className="mt-1 size-4 accent-[#6b95ff]" checked={settings.demoMode} onChange={(e) => updateSettings({ demoMode: e.target.checked })} />
            <span><span className="block text-text">Demo mode</span><span className="block text-sm text-text-2">Replies come from fixed local guidance, not an AI model, and are labelled as demo. Useful when no key is configured.</span></span>
          </label>
        </Card>

        <Card className="p-6" as="section">
          <h2 className="mb-1 text-base">Your data</h2>
          <p className="mb-4 text-sm text-text-2">Progress, notes, submissions and mentor chats live in this browser's local storage. Clearing site data removes them, so export a copy now and then.</p>
          <p lang="hi" className="mb-4 text-sm text-text-2">जानकारी की प्रति में प्रमाण फ़ाइलें नहीं आतीं। उन्हें पहले अपने काम वाले पन्ने से अलग डाउनलोड कर लो।</p>
          {deleteError && <p lang="hi" role="alert" className="mb-4 text-sm text-bad">प्रमाण फ़ाइलें नहीं मिटा पाए। बाकी जानकारी भी नहीं हटाई गई।</p>}
          <div className="flex flex-wrap gap-3">
            <Button onClick={download}>Export data (JSON)</Button>
            <Button variant="danger" disabled={deleting} onClick={() => { setDeleteError(false); setConfirm(true) }}>Delete all data</Button>
          </div>
        </Card>

        <p className="text-[13px] leading-5 text-text-3">DOLOOP evaluations are practice feedback against a visible rubric. They are not official certification.</p>
      </div>
      <ConfirmDialog open={confirm} danger title="Delete all DOLOOP data?" confirmLabel="Delete everything"
        body="This removes your progress, notes, submissions, portfolio, evidence files and mentor chats from this browser. Download the evidence files separately before deleting."
        onCancel={() => setConfirm(false)} onConfirm={() => void deleteAll()} />
    </>
  )
}
