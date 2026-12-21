import { JOURNEY_KEY } from '../lib/learnerJourney'
import { PILOT_KEY } from '../lib/webPilot'
import { WorkspaceRecovery } from '../components/WorkspaceRecovery'
import { clearEvidence } from '../lib/localEvidence'
import { useState } from 'react'
import { Database, Monitor, Moon, Sparkles, Sun, UserRound } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { Button, Card, ConfirmDialog, Field, PageHeader, TextInput } from '../components/ui'
import { useToast } from '../components/Toast'
import { chooseTheme, getTheme, type Theme } from '../lib/appearance'

const sections = [
  { id: 'appearance', name: 'Appearance', icon: Monitor },
  { id: 'profile', name: 'Profile', icon: UserRound },
  { id: 'mentor-preferences', name: 'Mentor preferences', icon: Sparkles },
  { id: 'your-data', name: 'Your data', icon: Database },
]
const choices = [
  { value: 'dark', label: 'Dark', Icon: Moon },
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'system', label: 'System', Icon: Monitor },
] as const

export default function SettingsPage() {
  const { state, updateSettings, resetAll, exportJson } = useApp()
  const { settings } = state
  const toast = useToast()
  const [confirm, setConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(false)
  const [theme, setTheme] = useState(getTheme)
  const [themeWarning, setThemeWarning] = useState(false)

  function updateTheme(next: Theme) {
    setTheme(next)
    setThemeWarning(!chooseTheme(next))
  }

  async function deleteAll() {
    if (deleting) return
    setDeleting(true)
    try {
      await clearEvidence()
      localStorage.removeItem(PILOT_KEY)
      localStorage.removeItem(JOURNEY_KEY)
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
      <div className="grid max-w-5xl items-start gap-5 md:grid-cols-[12.5rem_minmax(0,1fr)]">
        <nav aria-label="Settings sections" className="no-print flex flex-wrap gap-1 rounded-card border border-ink-line bg-ink-deep p-2 md:sticky md:top-20 md:flex-col">
          {sections.map(({ id, name, icon: Icon }) => <a key={id} href={`#${id}`} className="flex min-h-10 items-center gap-2 rounded-control px-2.5 text-sm text-text-2 hover:bg-ink-hover hover:text-text"><Icon size={16} aria-hidden />{name}</a>)}
        </nav>
        <div className="min-w-0 space-y-4">
        <Card className="p-4 sm:p-6" as="section">
          <h2 id="appearance" tabIndex={-1} className="scroll-mt-20 text-base">Appearance</h2>
          <p className="mt-1 text-sm text-text-2">Choose how DOLOOP looks in this browser. System follows the device's theme.</p>
          <fieldset className="mt-4">
            <legend className="sr-only">Color theme</legend>
            <div className="grid grid-cols-3 gap-2">
              {choices.map(({ value, label, Icon }) => <label key={value} className="relative min-w-0">
                <input type="radio" name="theme" className="peer sr-only" checked={theme === value} onChange={() => updateTheme(value)} />
                <span className="flex min-h-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-control border border-ink-line bg-ink-deep px-1 text-sm text-text-2 hover:bg-ink-hover peer-checked:border-accent peer-checked:text-accent peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"><Icon size={18} aria-hidden />{label}</span>
              </label>)}
            </div>
          </fieldset>
          {themeWarning && <p role="status" className="mt-3 text-sm text-warn">This browser cannot save the theme. It applies for this visit only.</p>}
        </Card>
        <Card className="space-y-4 p-4 sm:p-6" as="section">
          <h2 id="profile" tabIndex={-1} className="scroll-mt-20 text-base">Profile</h2>
          <Field label="Display name" hint="Shown on your overview and portfolio.">
            {(f) => <TextInput {...f} aria-describedby={f.describedBy} maxLength={60} value={settings.displayName} onChange={(e) => updateSettings({ displayName: e.target.value })} />}
          </Field>
        </Card>

        <Card className="p-4 sm:p-6" as="section">
          <h2 id="mentor-preferences" tabIndex={-1} className="mb-3 scroll-mt-20 text-base">Mentor preferences</h2>
          <label className="flex cursor-pointer gap-3">
            <input type="checkbox" className="mt-1 size-4 accent-accent" checked={settings.demoMode} onChange={(e) => updateSettings({ demoMode: e.target.checked })} />
            <span><span className="block text-text">Demo mode</span><span className="block text-sm text-text-2">Replies come from fixed local guidance, not an AI model, and are labelled as demo.</span></span>
          </label>
        </Card>

        <Card className="p-4 sm:p-6" as="section">
          <h2 id="your-data" tabIndex={-1} className="mb-1 scroll-mt-20 text-base">Your data</h2>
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
      </div>
      <ConfirmDialog open={confirm} danger title="Delete all DOLOOP data?" confirmLabel="Delete everything"
        body="This removes your progress, notes, submissions, portfolio, pilot attempts, evidence files and mentor chats from this browser. Download the evidence files separately before deleting."
        onCancel={() => setConfirm(false)} onConfirm={() => void deleteAll()} />
    </>
  )
}
