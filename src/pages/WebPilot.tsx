import { PublicPageContent } from '../components/PublicPageContent'
import { AICodeEditor } from '../components/ui/ai-code-editor'
import { useCopy } from '../components/Bulletin'
import { useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Badge, Button, ButtonLink, Card, PageHeader, TextInput } from '../components/ui'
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
  return <PilotView key={taskId ?? 'overview'} taskId={taskId} />
}

function PilotView({ taskId }: { taskId?: string }) {
  const [saved] = useState(load)
  const storage = useRef(saved.raw)
  const [history, setHistory] = useState(saved.data)
  const copy = useCopy()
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

  const changed = !!record && (input.html !== record.latest.html ||
    input.css !== record.latest.css || input.url.trim() !== record.latest.url)
  function editDraft(patch: Partial<PilotInput>) {
    setInput(current => ({ ...current, ...patch }))
    setError('')
    setNotice('')
    setHints(0)
  }

  const submitted = record?.submitted && record.submitted.at === record.latest.at
  function submitProof() {
    if (!task || !record || changed || submitted || !results?.latest.passed) return
    try {
      const next = { ...history, [task.id]: { ...record, submitted: record.latest } }
      const raw = JSON.stringify(next)
      if (raw.length > PILOT_STORE_LIMIT || localStorage.getItem(PILOT_KEY) !== storage.current) throw new Error()
      localStorage.setItem(PILOT_KEY, raw)
      storage.current = raw
      setHistory(next)
      setError('')
      setNotice('Submitted to My Evidence and recorded in Progress in this browser.')
    } catch {
      setError('Submission failed. Download your proof, then reload and try again.')
    }
  }

  function saveProof() {
    if (!task || !record || !results?.latest.passed || changed) return
    const proof = { challenge: task.title, assessment: 'Local static checks, not a credential',
      attempts: record.count, first: { ...record.first, result: results.first }, latest: { ...record.latest, result: results.latest } }
    const url = URL.createObjectURL(new Blob([JSON.stringify(proof, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'deletuto-' + task.id + '-practice-proof.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function check(event: FormEvent) {
    event.preventDefault()
    if (!task || saved.blocked || !supported) return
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

  if (taskId && !task) return <><PageHeader title="Challenge not found" subtitle="This Web Pilot task does not exist." /><ButtonLink to="/web-pilot">View available tasks</ButtonLink></>
  if (!task) return <>
    <PageHeader title={taskId ? 'Challenge not found' : 'Free Web Development Path'} subtitle={copy['path-web'] || 'Five beginner challenges and one landing-page capstone. Build, check, revise, and keep proof of your progress.'} />
    {saved.blocked && <p role="alert" className="mb-4 text-sm text-bad">Saved pilot work could not be opened. Do not clear browser data if you need to keep it.</p>}
    <Card as="section" className="mb-6 p-4 sm:p-6">
      <h2 className="text-base">Your practice history</h2>
      <p className="mt-1 text-sm text-text-2">Free, English-only practice with progress saved in this browser. No sign-in or upload required. Begin with basic HTML and CSS.</p>
      <p className="mt-2 text-sm text-text-2">{Object.keys(history).length} of 6 attempted · {completed} passed local checks. Open a challenge to review its saved first and latest results.</p>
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
    <PublicPageContent path="/web-pilot" />
  </>

  return <>
    <Link to="/web-pilot" className="mb-4 inline-block text-sm text-text-2">← Free Web Development Path</Link>
    <PageHeader title={task.title} subtitle={copy['task-' + task.id] || task.brief} />
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(270px,0.4fr)]">
      <Card as="section" className="min-w-0 space-y-4 p-3 sm:p-4">
        <h2 className="text-base">Practice workspace</h2>
        <p className="text-sm text-text-2">Write or paste your code, preview your layout, and check the requirements. Checked attempts stay in this browser.</p>
        {!supported && <p role="alert" className="text-sm text-bad">This browser does not support the local code checker.</p>}
        {saved.blocked && <p role="alert" className="text-sm text-bad">Saved work could not be opened. New attempts are not saved over it.</p>}
        <form className="space-y-3" onSubmit={check}>
          <AICodeEditor source={input} onChange={editDraft} limit={CODE_LIMIT} initialMode="split" />
          <label className="block text-sm"><span className="mb-1 block">HTTPS project URL (optional)</span><TextInput type="url" value={input.url} maxLength={1200} onChange={e => editDraft({ url: e.target.value })} /></label>
          <Button type="submit" variant="primary" disabled={!supported || saved.blocked}>{record ? 'Check revised attempt' : 'Check first attempt'}</Button>
        </form>
        {error && <p role="alert" className="text-sm text-bad">{error}</p>}
        <p role="status" className="text-sm text-text-2">{changed
          ? 'Unsaved changes. Check your revision to update your result and proof.'
          : notice}</p>
      </Card>
      <div className="min-w-0 space-y-4">
        <Card as="section" className="space-y-3 p-4 sm:p-6">
          <h2 className="text-base">{changed ? 'Previous checked version' : results ? 'Your latest result' : 'What the checker looks for'}</h2>
          <p className="text-sm text-text-2">Pass at {PASS_SCORE}/100 with every required check. Static checks cannot prove the layout looks right or certify a skill.</p>
          {task && supported && <ul className="space-y-2 text-sm text-text-2">{(results?.latest ?? assessPilot(task, emptyInput)).checks.map(rule =>
            <li key={rule.id}><span className="text-text">{results ? rule.pass ? 'Found: ' : 'Needs work: ' : ''}{rule.title}{rule.critical ? ' (required)' : ''}</span>
              {(!results || !rule.pass) && <span className="block">{rule.help}</span>}</li>)}</ul>}
          {record && results && <div className="space-y-1 border-t border-ink-line pt-3 text-sm">
            <p className="font-semibold text-text">{results.latest.score}/100 · {results.latest.passed ? 'Passed local checks' : 'Revise and try again'}</p>
            <p className="text-text-2">First: {results.first.score}/100 · Latest: {results.latest.score}/100 · {record.count} {record.count === 1 ? 'attempt' : 'attempts'} saved</p>
            {results.latest.passed && <div className="flex flex-wrap items-center gap-3 py-2">
              <Button type="button" variant="primary" disabled={changed || !!submitted} onClick={submitProof}>
                {submitted ? 'Submitted' : 'Submit to Evidence'}
              </Button>
              <Button type="button" size="sm" disabled={changed} onClick={saveProof}>Download practice proof</Button>
              <Link className="text-accent underline" to="/portfolio">My Evidence</Link>
              <Link className="text-accent underline" to="/progress">Progress</Link>
            </div>}
            {record.count > 1 && <details className="text-text-2"><summary className="cursor-pointer">Review the first result</summary>
              <ul className="mt-2 space-y-1">{results.first.checks.map(rule => <li key={rule.id}>{rule.pass ? 'Found' : 'Missing'}: {rule.title}</li>)}</ul>
            </details>}
          </div>}
        </Card>
        <Card as="section" className="space-y-3 p-4 sm:p-6">
          {results?.latest.passed ? <>
            <h2 className="text-base">Next step</h2>
            <p className="text-sm text-text-2">{changed
              ? 'Check your changes before submitting or downloading proof.'
              : 'Your passing result appears in Evidence and Progress. Submit to keep this version when you revise.'}</p>
            {!changed && <Link className="text-accent underline" to="/web-pilot">Choose another task</Link>}
          </> : <>
          <h2 className="text-base">{changed ? 'Hints for the previous check' : 'Hints'}</h2>
          <p className="text-sm text-text-2">Try on your own first. Reveal only as much help as you need.</p>
          {hintStages.slice(0, hints).map(([title, body]) => <p key={title} className="text-sm text-text-2"><strong className="text-text">{title}:</strong> {body}</p>)}
          {hints < hintStages.length && <Button size="sm" onClick={() => setHints(hints + 1)}>Reveal hint {hints + 1} of 4</Button>}
          </>}
        </Card>
      </div>
    </div>
  </>
}
