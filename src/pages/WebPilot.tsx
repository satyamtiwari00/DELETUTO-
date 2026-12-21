import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import type { User } from '@supabase/supabase-js'
import { account, readCloud, writeCloud } from '../services/pilotAccount'
import { importMissingAttempts, type SyncSnapshot } from '../lib/pilotSync'
import { Link, useParams } from 'react-router-dom'
import { Badge, Button, ButtonLink, Card, PageHeader, TextArea, TextInput } from '../components/ui'
import PilotWalkthrough from '../components/PilotWalkthrough'
import {
  assessPilot, CODE_LIMIT, emptyInput, hintsFor, nextHistory, PASS_SCORE, PILOT_KEY, PILOT_STORE_LIMIT,
  readPilotData, readPilotInput, webTasks, type PilotData, type PilotInput,
} from '../lib/webPilot'

function load() {
  try {
    const raw = localStorage.getItem(PILOT_KEY)
    return { raw, data: readPilotData(raw), blocked: false }
  } catch {
    return { raw: null, data: {} as PilotData, blocked: true }
  }
}

export default function WebPilot() {
  const { taskId } = useParams()
  if (!account) return <PilotView key={taskId ?? 'overview'} taskId={taskId} />
  return <AccountPilot taskId={taskId} />
}

function AccountPilot({ taskId }: { taskId?: string }) {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    const listener = account!.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setReady(true)
    })
    return () => listener.data.subscription.unsubscribe()
  }, [])
  async function signIn() {
    setBusy(true); setError('')
    try {
      const { error } = await account!.auth.signInWithOAuth({
        provider: 'google', options: { redirectTo: new URL('/web-pilot', location.origin).href },
      })
      if (error) throw error
    } catch {
      setError('Google sign-in could not start. Please try again.')
      setBusy(false)
    }
  }
  async function signOut() {
    setBusy(true); setError('')
    try {
      const { error } = await account!.auth.signOut({ scope: 'local' })
      if (error) throw error
    } catch { setError('Could not sign out. Please try again.') }
    finally { setBusy(false) }
  }
  if (!ready) return <p role="status">Checking sign-in…</p>
  return <>
    {!taskId && <Card as="section" className="mb-4 space-y-2 p-4">
      <h2 className="text-base">Practice across devices</h2>
      <p className="text-sm text-text-2">{user
        ? 'Checked attempts are stored in your account. Mentor chats, other workspaces and code you have not checked are not synced.'
        : 'Sign in to see checked Web Development Pilot attempts on your other devices. Existing work in this browser stays local unless you choose to copy it.'}</p>
      <Button type="button" disabled={busy} onClick={user ? signOut : signIn}>{user ? 'Sign out' : 'Continue with Google'}</Button>
      {user?.email && <p className="text-sm text-text-2">{user.email}</p>}
      {error && <p role="alert" className="text-sm text-bad">{error}</p>}
    </Card>}
    {user ? <CloudPilot key={user.id + ':' + (taskId ?? 'overview')} userId={user.id} taskId={taskId} />
      : <PilotView key={'local:' + (taskId ?? 'overview')} taskId={taskId} />}
  </>
}

function CloudPilot({ userId, taskId }: { userId: string; taskId?: string }) {
  const [start, setStart] = useState<SyncSnapshot | null>(null)
  const [failed, setFailed] = useState(false)
  const [request, setRequest] = useState(0)
  useEffect(() => {
    let active = true
    readCloud(userId).then(value => { if (active) setStart(value) }, () => { if (active) setFailed(true) })
    return () => { active = false }
  }, [userId, request])
  if (failed) return <div className="space-y-3"><p role="alert">Could not load account progress. No work was replaced.</p>
    <Button onClick={() => { setFailed(false); setRequest(x => x + 1) }}>Retry</Button>
    {taskId && <ButtonLink to="/web-pilot">Back to pilot</ButtonLink>}
  </div>
  if (!start) return <p role="status">Loading account progress…</p>
  return <PilotView taskId={taskId} initialCloud={start} userId={userId} />
}

function PilotView({ taskId, initialCloud, userId }: { taskId?: string; initialCloud?: SyncSnapshot; userId?: string }) {
  const [saved] = useState(() => initialCloud ? { raw: null, data: initialCloud.data, blocked: false } : load())
  const revision = useRef(initialCloud?.revision ?? 0)
  const flight = useRef(false)
  const [sending, setSending] = useState(false)
  const storage = useRef(saved.raw)
  const [history, setHistory] = useState(saved.data)
  const task = webTasks.find(item => item.id === taskId)
  const [input, setInput] = useState<PilotInput>(task ? history[task.id]?.latest ?? emptyInput : emptyInput)
  const [hints, setHints] = useState(0)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const record = task && history[task.id]
  const supported = typeof CSSStyleSheet !== 'undefined' && typeof CSSStyleSheet.prototype.replaceSync === 'function'
  const results = useMemo(() => {
    if (!task || !record || !supported) return null
    try { return { first: assessPilot(task, record.first), latest: assessPilot(task, record.latest) } } catch { return null }
  }, [task, record, supported])

  const completed = useMemo(() => supported ? webTasks.filter(item => {
    const latest = history[item.id]?.latest
    try { return !!latest && assessPilot(item, latest).passed } catch { return false }
  }).length : 0, [history, supported])
  const failed = results?.latest.checks.find(rule => !rule.pass && rule.critical) ?? results?.latest.checks.find(rule => !rule.pass)
  const hintStages = hintsFor(failed?.id ?? task?.checks[0] ?? 'heading')

  function saveProof() {
    if (!task || !record || !results) return
    const proof = { challenge: task.title, assessment: 'Local static checks, not a credential',
      attempts: record.count, first: { ...record.first, result: results.first }, latest: { ...record.latest, result: results.latest } }
    const url = URL.createObjectURL(new Blob([JSON.stringify(proof, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'doloop-' + task.id + '-practice-proof.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function sync(next: PilotData, message: string) {
    if (!userId || flight.current) return false
    flight.current = true
    setSending(true)
    setError('')
    setNotice('')
    try {
      const saved = await writeCloud(userId, revision.current, next)
      revision.current = saved.revision
      setHistory(saved.data)
      setNotice(message)
      return true
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not sync.')
      return false
    } finally {
      flight.current = false
      setSending(false)
    }
  }

  async function refresh() {
    if (!userId || flight.current) return
    flight.current = true
    setSending(true)
    setError('')
    try {
      const saved = await readCloud(userId)
      revision.current = saved.revision
      setHistory(saved.data)
      setNotice('Account progress refreshed. Editor text was not changed.')
    } catch { setError('Could not refresh account progress.') }
    finally {
      flight.current = false
      setSending(false)
    }
  }

  async function importLocal() {
    const local = load()
    const result = importMissingAttempts(history, local.data)
    if (!result.count) { setNotice('No additional local attempts to copy.'); return }
    await sync(result.data, 'Local attempts copied. Your browser copy was not changed.')
  }

  async function check(event: FormEvent) {
    event.preventDefault()
    if (!task || saved.blocked || !supported || flight.current) return
    setError('')
    setNotice('')
    const artifact = readPilotInput(input)
    if (!artifact) { setError('Paste some HTML or CSS within the limits. Any optional URL must be HTTPS and contain no credentials.'); return }
    try { assessPilot(task, artifact) } catch { setError('This browser cannot check that code. Try a recent browser.'); return }
    if (record && artifact.html === record.latest.html && artifact.css === record.latest.css && artifact.url === record.latest.url) {
      setError('Change your code or project URL before saving another attempt.')
      return
    }
    const next = { ...history, [task.id]: nextHistory(record, artifact, new Date().toISOString()) }
    if (userId) {
      if (await sync(next, 'Attempt checked and synced.')) setHints(0)
      return
    }
    try {
      if (localStorage.getItem(PILOT_KEY) !== storage.current) throw new Error('stale')
      const raw = JSON.stringify(next)
      if (raw.length > PILOT_STORE_LIMIT) throw new Error('too large')
      localStorage.setItem(PILOT_KEY, raw)
      storage.current = raw
      setHistory(next)
      setHints(0)
      setNotice('Attempt checked and saved.')
    } catch {
      setError('Could not save this attempt. Copy your code somewhere safe, then reload and try again.')
    }
  }

  if (!task) return <>
    <PageHeader title={taskId ? 'Challenge not found' : 'Web Development Pilot'} subtitle="Five beginner challenges and one landing-page capstone. Build, check, revise, and keep proof of your progress." />
    {saved.blocked && <p role="alert" className="mb-4 text-sm text-bad">Saved pilot work could not be opened. Do not clear browser data if you need to keep it.</p>}
    <Card as="section" className="mb-6 p-4 sm:p-6">
      <h2 className="text-base">Your practice history</h2>
      <p className="mt-1 text-sm text-text-2">{userId ? 'Saved to your account after each successful check.' : 'Free, English-only, and saved on this browser. No sign-in or upload. Begin with basic HTML and CSS.'}</p>
      <p className="mt-2 text-sm text-text-2">{Object.keys(history).length} of 6 attempted · {completed} passed local checks. Open a challenge to review its saved first and latest results.</p>
      {userId && <div className="mt-3 space-y-2">
        <Button onClick={refresh} disabled={sending}>Refresh progress</Button>
        <p className="text-sm text-text-2">Copying uploads saved Pilot code and project links from this browser only for challenges not already saved to your account.</p>
        <Button onClick={importLocal} disabled={sending}>Copy missing local attempts</Button>
        {userId && <Button type="button" onClick={refresh} disabled={sending}>Refresh progress</Button>}
        {error && <p role="alert" className="text-sm text-bad">{error}</p>}
        <p role="status" className="text-sm text-text-2">{notice}</p>
      </div>}
    </Card>
    {supported && <PilotWalkthrough />}
    <ol className="grid gap-3 sm:grid-cols-2">
      {webTasks.map((item, i) => <li key={item.id}>
        <Card className="h-full space-y-3 p-4 sm:p-6">
          <Badge tone="teal">{i === 5 ? 'Capstone' : `Challenge ${i + 1}`} · {item.time}</Badge>
          <h2 className="text-lg">{item.title}</h2>
          <p className="text-sm text-text-2">{item.brief}</p>
          <ButtonLink to={`/web-pilot/${item.id}`} size="sm">{history[item.id] ? 'Resume' : 'Start'} {item.title}</ButtonLink>
        </Card>
      </li>)}
    </ol>
  </>

  return <>
    <Link to="/web-pilot" className="mb-4 inline-block text-sm text-text-2">← Web Development Pilot</Link>
    <PageHeader title={task.title} subtitle={task.brief} />
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.78fr)]">
      <Card as="section" className="min-w-0 space-y-4 p-4 sm:p-6">
        <h2 className="text-base">Submit your attempt</h2>
        <p className="text-sm text-text-2">Build in your own editor, then paste your HTML and CSS here. The checker reads their structure. It does not render the page, run scripts, or open your optional link. {userId ? 'A successful check syncs your code to your account.' : 'Your code is saved only in this browser when you submit.'}</p>
        {!supported && <p role="alert" className="text-sm text-bad">This browser does not support the local code checker.</p>}
        {saved.blocked && <p role="alert" className="text-sm text-bad">Saved work could not be opened. New attempts are not saved over it.</p>}
        <form className="space-y-3" onSubmit={check}>
          <label className="block text-sm"><span className="mb-1 block">HTML code</span><TextArea rows={8} className="font-mono" value={input.html} spellCheck={false} maxLength={CODE_LIMIT} onChange={e => setInput({ ...input, html: e.target.value })} /></label>
          <label className="block text-sm"><span className="mb-1 block">CSS code</span><TextArea rows={6} className="font-mono" value={input.css} spellCheck={false} maxLength={CODE_LIMIT} onChange={e => setInput({ ...input, css: e.target.value })} /></label>
          <label className="block text-sm"><span className="mb-1 block">HTTPS project URL (optional)</span><TextInput type="url" value={input.url} maxLength={1200} onChange={e => setInput({ ...input, url: e.target.value })} /></label>
          <Button type="submit" variant="primary" disabled={!supported || saved.blocked || sending}>{record ? 'Check revised attempt' : 'Check first attempt'}</Button>
        </form>
        {userId && <Button type="button" onClick={refresh} disabled={sending}>Refresh progress</Button>}
        {error && <p role="alert" className="text-sm text-bad">{error}</p>}
        <p role="status" className="text-sm text-text-2">{notice}</p>
      </Card>
      <div className="min-w-0 space-y-4">
        <Card as="section" className="space-y-3 p-4 sm:p-6">
          <h2 className="text-base">{results ? 'Your latest result' : 'What the checker looks for'}</h2>
          <p className="text-sm text-text-2">Pass at {PASS_SCORE}/100 with every required check. Static checks cannot prove the layout looks right or certify a skill.</p>
          {task && supported && <ul className="space-y-2 text-sm text-text-2">{(results?.latest ?? assessPilot(task, emptyInput)).checks.map(rule =>
            <li key={rule.id}><span className="text-text">{results ? rule.pass ? 'Found: ' : 'Needs work: ' : ''}{rule.title}{rule.critical ? ' (required)' : ''}</span>
              {(!results || !rule.pass) && <span className="block">{rule.help}</span>}</li>)}</ul>}
          {record && results && <div className="space-y-1 border-t border-ink-line pt-3 text-sm">
            <p className="font-semibold text-text">{results.latest.score}/100 · {results.latest.passed ? 'Passed local checks' : 'Revise and try again'}</p>
            <p className="text-text-2">First: {results.first.score}/100 · Latest: {results.latest.score}/100 · {record.count} {record.count === 1 ? 'attempt' : 'attempts'} saved</p>
            {results.latest.passed && <Button type="button" size="sm" onClick={saveProof}>Download practice proof</Button>}
            {record.count > 1 && <details className="text-text-2"><summary className="cursor-pointer">Review the first result</summary>
              <ul className="mt-2 space-y-1">{results.first.checks.map(rule => <li key={rule.id}>{rule.pass ? 'Found' : 'Missing'}: {rule.title}</li>)}</ul>
            </details>}
          </div>}
        </Card>
        <Card as="section" className="space-y-3 p-4 sm:p-6">
          <h2 className="text-base">Hints</h2>
          <p className="text-sm text-text-2">Try on your own first. Reveal only as much help as you need.</p>
          {hintStages.slice(0, hints).map(([title, body]) => <p key={title} className="text-sm text-text-2"><strong className="text-text">{title}:</strong> {body}</p>)}
          {hints < hintStages.length && <Button size="sm" onClick={() => setHints(hints + 1)}>Reveal hint {hints + 1} of 4</Button>}
        </Card>
      </div>
    </div>
  </>
}
