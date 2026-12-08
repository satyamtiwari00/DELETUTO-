import { useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, RotateCcw, Sparkles } from 'lucide-react'
import { getChallenge } from '../data'
import { useApp } from '../store/AppStore'
import { latestSubmission } from '../lib/progress'
import { MIN_CRITERION, PASS_PERCENT, parseAiEvaluation } from '../lib/evaluation'
import { challengeContext, MentorError, postMentor } from '../services/mentor'
import { formatDate } from '../lib/utils'
import type { EvalResult } from '../types'
import { Badge, Button, ButtonLink, Card, ConfirmDialog, EmptyState, ErrorState, ProgressBar, Segmented, Skeleton } from '../components/ui'
import { LoopStages } from '../components/LoopStages'
import { StatusBadge } from '../components/StatusBadge'
import { useToast } from '../components/Toast'

const LABELS = ['Missing', 'Weak', 'Partial', 'Solid', 'Strong']

function List({ title, items, tone }: { title: string; items: string[]; tone: 'green' | 'amber' | 'blue' }) {
  return (
    <Card className="p-5" as="section">
      <h3 className="mb-3 flex items-center gap-2 text-base">{title} <Badge tone={tone}>{items.length}</Badge></h3>
      {items.length ? <ul className="list-disc space-y-2 pl-5 text-sm text-text-2">{items.map((s, i) => <li key={i}>{s}</li>)}</ul> : <p className="text-sm text-text-3">Nothing to list.</p>}
    </Card>
  )
}

export default function Evaluation() {
  const { id } = useParams()
  const nav = useNavigate()
  const toast = useToast()
  const { state, saveAiEvaluation, requestRevision, complete } = useApp()
  const c = getChallenge(id)
  const p = c && state.progress[c.id]
  const [aiState, setAiState] = useState<'idle' | 'loading' | 'error'>('idle')
  const [aiError, setAiError] = useState<{ code: string; message: string } | null>(null)
  const [view, setView] = useState<'ai' | 'rules'>('ai')
  const [confirm, setConfirm] = useState(false)
  const abort = useRef<AbortController | null>(null)

  if (!c) return <ErrorState title="Challenge not found" action={<ButtonLink to="/challenges" variant="primary">Browse challenges</ButtonLink>} />
  const sub = latestSubmission(p || undefined)
  const ev = sub && p ? p.evaluations[sub.id] : undefined
  if (!p || !sub || !ev) {
    return <EmptyState title="Nothing to evaluate yet" body="Submit your project to get a rubric-based evaluation." action={<ButtonLink to={p ? `/workspace/${c.id}` : `/challenges/${c.id}`} variant="primary">{p ? 'Back to workspace' : 'Open challenge'}</ButtonLink>} />
  }

  const shown: EvalResult = view === 'ai' && ev.ai ? ev.ai : ev.rules
  const effective: EvalResult = ev.ai ?? ev.rules
  const canAct = p.status === 'submitted'

  async function askAi() {
    if (!c || !sub) return
    abort.current?.abort()
    const ctrl = new AbortController()
    abort.current = ctrl
    setAiState('loading')
    setAiError(null)
    try {
      const out = await postMentor({
        mode: 'evaluate', language: state.settings.language, hintLevel: 1, messages: [],
        challenge: challengeContext(c),
        evaluation: {
          url: sub.url, explanation: sub.explanation, evidence: sub.evidence, aiUse: sub.aiUse,
          deliverables: c.deliverables.map((d) => ({ label: d.label, done: sub.deliverablesDone.includes(d.id) })),
          rubric: c.criteria.map((r) => ({ id: r.id, label: r.label, description: r.description, weight: r.weight })),
        },
      }, ctrl.signal)
      let parsed: EvalResult
      try { parsed = parseAiEvaluation(out.reply, c, out.model) } catch {
        throw new MentorError('upstream', 'The AI replied in a format that could not be read as a rubric result. Retry, the model usually succeeds on a second attempt.')
      }
      saveAiEvaluation(c.id, sub.id, parsed)
      setView('ai')
      setAiState('idle')
    } catch (e) {
      if (ctrl.signal.aborted) return
      const err = e instanceof MentorError ? e : new MentorError('upstream', 'Something went wrong. Retry.')
      setAiError({ code: err.code, message: err.message })
      setAiState('error')
    }
  }

  return (
    <>
      <ButtonLink to={`/challenges/${c.id}`} variant="ghost" size="sm" className="-ml-3 mb-4"><ArrowLeft size={14} aria-hidden /> {c.title}</ButtonLink>

      <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-[1.15] sm:text-[32px]">Evaluation</h1>
          <p className="mt-2 text-text-2">Version {sub.version} · submitted {formatDate(sub.submittedAt, true)}</p>
          <div className="mt-4 flex flex-wrap items-center gap-4"><LoopStages status={p.status} /><StatusBadge status={p.status} /></div>
        </div>
        <div className="text-right">
          <p className="tabular text-[44px] font-medium leading-none">{effective.percent}<span className="text-xl text-text-3">%</span></p>
          <p className={effective.passed ? 'mt-2 text-sm text-ok' : 'mt-2 text-sm text-warn'}>{effective.passed ? 'Meets the rubric' : 'Needs revision'}</p>
        </div>
      </header>

      {ev.ai && (
        <div className="mb-6"><Segmented label="Result source" value={view} onChange={setView} options={[{ value: 'ai', label: 'AI feedback' }, { value: 'rules', label: 'Rule-based check' }]} /></div>
      )}

      <p className="mb-6 max-w-3xl rounded-card border border-ink-line bg-ink-card px-4 py-3 text-[13px] leading-5 text-text-2">
        <Badge tone={shown.kind === 'ai' ? 'teal' : 'neutral'} className="mr-2">{shown.kind === 'ai' ? `AI feedback${shown.model ? ` · ${shown.model}` : ''}` : 'Rule-based check'}</Badge>
        {shown.note} Not an official certification. Pass needs {PASS_PERCENT}% and at least {MIN_CRITERION} on every criterion{ev.ai ? '; the AI result decides when present' : ''}.
      </p>

      <Card className="mb-6 p-6" as="section">
        <h2 className="mb-5 text-base">Rubric</h2>
        <ul className="space-y-6">
          {c.criteria.map((r) => {
            const res = shown.criteria.find((x) => x.id === r.id)
            const score = res?.score ?? 0
            return (
              <li key={r.id}>
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-text">{r.label} <span className="font-mono text-[13px] text-text-3">{r.weight}%</span></p>
                  <p className="tabular font-mono text-sm text-text-2">{score}/4 · {LABELS[score]}</p>
                </div>
                <ProgressBar label={`${r.label} score`} value={(score / 4) * 100} tone={score >= MIN_CRITERION + 1 ? 'green' : 'blue'} />
                {res?.comment && <p className="mt-2 text-sm text-text-2">{res.comment}</p>}
              </li>
            )
          })}
        </ul>
      </Card>

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <List title="Strengths" items={shown.strengths} tone="green" />
        <List title="Gaps" items={shown.gaps} tone="amber" />
        <List title="Improvement suggestions" items={shown.suggestions} tone="blue" />
      </div>

      <Card className="mb-6 p-6" as="section">
        <h2 className="mb-1 flex items-center gap-2 text-base"><Sparkles size={16} strokeWidth={1.5} className="text-teal" aria-hidden /> AI feedback on your written submission</h2>
        <p className="mb-4 max-w-2xl text-sm text-text-2">Sends your explanation, evidence description and rubric to the mentor service. The model cannot open your link or run your project, so it judges what you wrote.</p>
        {state.settings.demoMode ? (
          <p className="text-sm text-warn">Demo mode is on, so AI feedback is unavailable. Turn it off in Settings to use the live mentor.</p>
        ) : aiState === 'loading' ? (
          <div role="status" aria-label="Requesting AI feedback" className="space-y-2"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-4 w-1/2" /><p className="pt-1 text-[13px] text-text-3">Waiting for the model. This can take up to a minute.</p></div>
        ) : (
          <>
            {aiState === 'error' && aiError && (
              <div role="alert" className="mb-4 rounded-card border border-[rgba(239,107,107,0.35)] bg-[rgba(239,107,107,0.06)] p-4 text-sm">
                <p className="font-medium">{aiError.code === 'not_configured' ? 'AI Mentor is not configured' : 'AI feedback failed'}</p>
                <p className="mt-1 text-text-2">{aiError.message}</p>
              </div>
            )}
            <Button onClick={askAi}>{aiState === 'error' ? <><RotateCcw size={14} aria-hidden /> Retry</> : ev.ai ? 'Ask again' : 'Get AI feedback'}</Button>
          </>
        )}
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        {canAct && (
          <>
            <Button variant="primary" size="lg" disabled={!effective.passed} onClick={() => setConfirm(true)}>Mark complete</Button>
            <Button size="lg" onClick={() => { requestRevision(c.id); nav(`/workspace/${c.id}`) }}>Revise project</Button>
            {!effective.passed && <p className="text-sm text-text-3">Completion unlocks once the result meets the rubric.</p>}
          </>
        )}
        {p.status === 'revision' && <ButtonLink to={`/workspace/${c.id}`} variant="primary" size="lg">Continue revising</ButtonLink>}
        {p.status === 'in_progress' && <ButtonLink to={`/workspace/${c.id}`} variant="primary" size="lg">Back to workspace</ButtonLink>}
        {p.status === 'completed' && <ButtonLink to={`/portfolio/${c.id}`} variant="primary" size="lg">View in portfolio</ButtonLink>}
      </div>

      <ConfirmDialog open={confirm} title="Mark this challenge complete?" confirmLabel="Mark complete"
        body="It will be added to your portfolio. You choose its visibility there, and it starts as part of your portfolio summary."
        onCancel={() => setConfirm(false)}
        onConfirm={() => { complete(c.id); setConfirm(false); toast('Added to your portfolio'); nav(`/portfolio/${c.id}`) }} />
    </>
  )
}
