import { JOURNEY_KEY } from '../lib/learnerJourney'
import { PILOT_KEY } from '../lib/webPilot'
import { WorkspaceRecovery } from '../components/WorkspaceRecovery'
import { clearEvidence } from '../lib/localEvidence'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAccountState, signOutHere } from '../services/doloopAuth'
import { Database, Monitor, Moon, Sparkles, Sun, UserRound } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { Button, Card, ConfirmDialog, Field, PageHeader, TextInput } from '../components/ui'
import { useToast } from '../components/Toast'
import { chooseTheme, getTheme, type Theme } from '../lib/appearance'

const sections = [
  { id: 'appearance', name: 'General', icon: Monitor },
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
  const account = useAccountState()
  const navigate = useNavigate()
  const { hash } = useLocation()
  const activeSection = sections.find(section => '#'+section.id === hash)?.id ?? 'appearance'
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState(false)
  useEffect(() => {
    const change = () => setTheme(getTheme())
    window.addEventListener('doloop:themechange', change)
    return () => window.removeEventListener('doloop:themechange', change)
  }, [])

  async function leaveAccount() {
    setSigningOut(true)
    setSignOutError(false)
    if (await signOutHere()) navigate('/account', { replace: true })
    else { setSigningOut(false); setSignOutError(true) }
  }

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
      toast('Browser data deleted')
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
    a.download = `deletuto-data-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <PageHeader title="Settings" subtitle="Manage your account and personal preferences." />
      <div className="stitch-settings mx-auto grid max-w-5xl items-start gap-4 md:grid-cols-[12rem_minmax(0,1fr)]">
        <nav aria-label="Settings sections" className="no-print flex flex-wrap gap-1 rounded-card border border-ink-line bg-ink-card p-2 md:flex-col">
          {sections.map(({ id, name, icon: Icon }) => <Link key={id} to={`#${id}`} aria-current={activeSection === id ? 'page' : undefined} className={'flex min-h-11 items-center gap-2 rounded-control px-3 text-sm transition-colors ' + (activeSection === id ? 'bg-accent/10 font-medium text-accent' : 'text-text-2 hover:bg-ink-hover hover:text-text')}><Icon size={16} aria-hidden />{name}</Link>)}
        </nav>
        <div className="min-w-0 space-y-4">
        <Card as="section" className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-6" aria-labelledby="workspace-account">
          <div className="flex min-w-0 items-center gap-3">
            <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-accent/10 text-accent"><UserRound size={19} /></span>
            <div className="min-w-0">
              <h2 id="workspace-account" className="truncate text-base">{settings.displayName.trim() || 'Your workspace'}</h2>
              <p className="text-sm text-text-2">{account === 'signed-in' ? 'Google account connected' : account === 'loading' ? 'Checking account…' : account === 'unavailable' ? 'Sign-in unavailable here. Work stays local.' : 'Guest session'}</p>
            </div>
          </div>
          {account === 'signed-in' && <Button size="sm" onClick={() => void leaveAccount()} disabled={signingOut}>Sign out</Button>}
          {account === 'signed-out' && <Link to="/account" className="inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">Sign in</Link>}
          {signOutError && <p role="alert" className="text-sm text-bad">Could not sign out. Please try again.</p>}
        </Card>
        {activeSection === 'appearance' && <Card className="p-4 sm:p-6" as="section">
          <h2 id="appearance" tabIndex={-1} className="scroll-mt-20 text-base">Appearance</h2>
          <p className="mt-1 text-sm text-text-2">Choose how DELETUTO looks in this browser. System follows the device's theme.</p>
          <fieldset className="mt-4">
            <legend className="sr-only">Color theme</legend>
            <div className="glass-theme-options grid grid-cols-3 gap-2">
              {choices.map(({ value, label, Icon }) => <label key={value} className="relative min-w-0">
                <input type="radio" name="theme" className="peer sr-only" checked={theme === value} onChange={() => updateTheme(value)} />
                <span className="flex min-h-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-control border border-ink-line bg-ink-card px-1 text-sm text-text-2 hover:bg-ink-hover peer-checked:border-accent peer-checked:text-accent peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"><Icon size={18} aria-hidden />{label}</span>
              </label>)}
            </div>
          </fieldset>
          <p className="mt-3 text-sm"><a href="/font-licenses.html" className="text-accent underline">Font licenses</a></p>
          {themeWarning && <p role="status" className="mt-3 text-sm text-warn">This browser cannot save the theme. It applies for this visit only.</p>}
        </Card>}
        {activeSection === 'profile' && <Card className="space-y-4 p-4 sm:p-6" as="section">
          <h2 id="profile" tabIndex={-1} className="scroll-mt-20 text-base">Profile</h2>
          <Field label="Display name" hint="Shown on your overview and portfolio.">
            {(f) => <TextInput {...f} aria-describedby={f.describedBy} maxLength={60} value={settings.displayName} onChange={(e) => updateSettings({ displayName: e.target.value })} />}
          </Field>
        </Card>}

        {activeSection === 'mentor-preferences' && <Card className="p-4 sm:p-6" as="section">
          <h2 id="mentor-preferences" tabIndex={-1} className="mb-3 scroll-mt-20 text-base">Mentor preferences</h2>
          <label className="mb-4 block">
            <span className="block text-text">Mentor language</span>
            <select className="field my-1" aria-label="Mentor language" value={settings.mentorLanguage}
              onChange={e => updateSettings({ mentorLanguage: e.target.value as typeof settings.mentorLanguage })}>
              <option value="auto">Auto (match my message)</option>
              <option value="en">English</option>
              <option value="hi">हिन्दी (Hindi)</option>
              <option value="hinglish">Hinglish</option>
            </select>
            <span className="block text-sm text-text-2">Applies to live chat, hints, AI feedback and voice typing. Auto voice typing uses your browser language (Hindi/Hinglish for Indian locales, English otherwise). Demo replies stay in English.</span>
          </label>
          <label className="flex cursor-pointer gap-3">
            <input type="checkbox" className="mt-1 size-4 accent-accent" checked={settings.demoMode} onChange={(e) => updateSettings({ demoMode: e.target.checked })} />
            <span><span className="block text-text">Demo mode</span><span className="block text-sm text-text-2">Replies come from fixed local guidance, not an AI model, and are labelled as demo.</span></span>
          </label>
        </Card>}

        {activeSection === 'your-data' && <Card className="p-4 sm:p-6" as="section">
          <h2 id="your-data" tabIndex={-1} className="mb-1 scroll-mt-20 text-base">Data controls &amp; privacy</h2>
          <p className="mb-4 text-sm text-text-2">Signing in does not copy your work. Use Workspace draft sync in a challenge workspace to copy notes, checked steps and HTML/CSS between this browser and your account. Other records stay here.</p>
          <p className="mb-4 text-sm text-text-2">Clearing this browser’s site data removes those local copies. This export includes workspace history and evidence text, but not separate pilot or Learning Path progress or attached files. Download those separately where available.</p>
          {deleteError && <p role="alert" className="mb-4 text-sm text-bad">Evidence files could not be deleted. Your other data was not removed.</p>}
          <div className="flex flex-wrap gap-3">
            <Button onClick={download}>Export data (JSON)</Button>
            <Button variant="danger" disabled={deleting} onClick={() => { setDeleteError(false); setConfirm(true) }}>Delete browser data</Button>
          </div>
          <WorkspaceRecovery />
        </Card>}

        <p className="text-[13px] leading-5 text-text-3">AI requests send the submitted text to the mentor service. DELETUTO evaluations are practice feedback against a visible rubric. They are not official certification. <a href="/privacy" className="text-accent underline">Privacy Policy</a> · <a href="/terms" className="text-accent underline">Terms</a> · <a href="/delete-account" className="text-accent underline">Request account deletion</a></p>
        </div>
      </div>
      <ConfirmDialog open={confirm} danger title="Delete DELETUTO browser data?" confirmLabel="Delete everything"
        body="This removes your progress, notes, submissions, portfolio, pilot attempts, evidence files and mentor chats from this browser. Download the evidence files separately before deleting. This does not remove your cloud drafts."
        onCancel={() => setConfirm(false)} onConfirm={() => void deleteAll()} />
    </>
  )
}

