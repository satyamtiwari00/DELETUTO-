import { useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, BadgeCheck, CircleAlert, CircleCheck, RotateCcw, Sparkles } from 'lucide-react'
import { getChallenge } from '../data'
import { useApp } from '../store/AppStore'
import { latestSubmission } from '../lib/progress'
import { evaluateRules, MIN_CRITERION, PASS_PERCENT, parseAiEvaluation } from '../lib/evaluation'
import { challengeContext, mentorFeedbackMessage, MentorError, postMentor, type MentorErrorCode } from '../services/mentor'
import { formatDate } from '../lib/utils'
import type { EvalResult } from '../types'
import { Badge, Button, ButtonLink, Card, ConfirmDialog, EmptyState, ErrorState, ProgressBar, Segmented, Skeleton, TextArea } from '../components/ui'
import { LoopStages } from '../components/LoopStages'
import { StatusBadge } from '../components/StatusBadge'
import { useToast } from '../components/Toast'
import { STITCH_REFLECTION_LIMIT, stitchChanges, stitchSourceText } from '../lib/StitchPractice'
import './StitchPractice.css'

const LABELS = ['Missing', 'Weak', 'Partial', 'Solid', 'Strong']

function List({ title, items, tone }: { title: string; items: string[]; tone: 'green' | 'amber' | 'blue' }) {
  return (
    <Card className="p-5" as="section">
      <h3 className="mb-3 flex items-center gap-2 text-base">{tone === 'green' ? <CircleCheck size={16} aria-hidden className="text-ok" /> : <CircleAlert size={16} aria-hidden className="text-warn" />} {title} <Badge tone={tone}>{items.length}</Badge></h3>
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
  const [allowedSubmission, setAllowedSubmission] = useState<string | null>(null)
  const [aiState, setAiState] = useState<'idle' | 'loading' | 'error'>('idle')
  const [aiError, setAiError] = useState<MentorErrorCode | null>(null)
  const [view, setView] = useState<'ai' | 'rules'>('ai')
  const [confirm, setConfirm] = useState(false)
  const [reflection, setReflection] = useState('')
  const [recheck, setRecheck] = useState<{ id: string; result: EvalResult } | null>(null)
  const abort = useRef<AbortController | null>(null)

  if (!c) return <ErrorState title="Challenge not found" action={<ButtonLink to="/challenges" variant="primary">Browse challenges</ButtonLink>} />
  const sub = latestSubmission(p || undefined)
  const ev = sub && p ? p.evaluations[sub.id] : undefined
  if (!p || !sub || !ev) {
    return <EmptyState title="Nothing to evaluate yet" body="Submit your project to get a rubric-based evaluation." action={<ButtonLink to={p ? `/workspace/${c.id}` : `/challenges/${c.id}`} variant="primary">{p ? 'Back to workspace' : 'Open challenge'}</ButtonLink>} />
  }

  const ruleResult = recheck?.id === sub.id ? recheck.result : ev.rules
  const checksPassed = ruleResult.criteria.filter(check => check.score >= MIN_CRITERION).length
  const shown: EvalResult = view === 'ai' && ev.ai ? ev.ai : ruleResult
  const effective: EvalResult = ev.ai ?? ev.rules
  const canAct = p.status === 'submitted'
  const first = p.submissions[0]
  const changes = stitchChanges(first, sub)

  async function askAi() {
    if (!c || !sub || allowedSubmission !== sub.id) return
    abort.current?.abort()
    const ctrl = new AbortController()
    abort.current = ctrl
    setAiState('loading')
    setAiError(null)
    try {
      const out = await postMentor({
        mode: 'evaluate', language: state.settings.mentorLanguage, hintLevel: 1, messages: [],
        challenge: challengeContext(c),
        evaluation: {
          explanation: sub.explanation, evidence: sub.evidence, aiUse: sub.aiUse,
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
      setAiError(err.code)
      setAiState('error')
    }
  }

  return (
    <div className="stitch-practice sp-review">
      <ButtonLink to={`/workspace/${c.id}`} variant="ghost" size="sm" className="-ml-3 mb-4"><ArrowLeft size={14} aria-hidden /> Back to workspace</ButtonLink>

      <header className="sp-review-header flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="sp-eyebrow">WORKSPACE / FEEDBACK</p>
          <h1>Feedback &amp; revision</h1>
          <p>{c.title} · Attempt #{sub.version} · {formatDate(sub.submittedAt, true)}</p>
          <div className="mt-4 flex flex-wrap items-center gap-4"><LoopStages status={p.status} /><StatusBadge status={p.status} /></div>
        </div>
        <div className="text-right">
          <p className="tabular text-[44px] font-medium leading-none">{effective.percent}<span className="text-xl text-text-3">%</span></p>
          <p className={effective.passed ? 'mt-2 text-sm text-ok' : 'mt-2 text-sm text-warn'}>{effective.passed ? 'Meets the rubric' : 'Needs revision'}</p>
        </div>
      </header>

      <Card className="mb-4 flex flex-wrap items-center justify-between gap-3 p-5" as="section">
        <div>
          <h2 className="text-base">Automated Checks</h2>
          <p className="mt-1 text-sm text-text-2">Checks your reported deliverables and rubric answers. This does not run your code.</p>
        </div>
        <div className="sp-actions">
          <Badge tone={checksPassed === ruleResult.criteria.length ? 'green' : 'amber'}>{checksPassed} / {ruleResult.criteria.length} criterion thresholds met</Badge>
          <Button size="sm" onClick={() => setRecheck({ id: sub.id, result: evaluateRules(c, sub) })}><RotateCcw size={14} aria-hidden /> Check again</Button>
        </div>
        {recheck?.id === sub.id && <p className="sp-caption w-full" role="status">Checks rerun on this saved attempt.</p>}
      </Card>

      {ev.ai && (
        <div className="mb-6"><Segmented label="Result source" value={view} onChange={setView} options={[{ value: 'ai', label: 'AI feedback' }, { value: 'rules', label: 'Rule-based check' }]} /></div>
      )}

      <p className="mb-6 max-w-3xl rounded-card border border-ink-line bg-ink-card px-4 py-3 text-[13px] leading-5 text-text-2">
        <Badge tone={shown.kind === 'ai' ? 'teal' : 'neutral'} className="mr-2">{shown.kind === 'ai' ? 'AI feedback' : 'Rule-based check'}</Badge>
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

      <div className="sp-review-grid">
        <List title="What worked" items={shown.strengths} tone="green" />
        <List title="What needs improvement" items={[...shown.gaps, ...shown.suggestions]} tone="amber" />
      </div>

      <Card className="mb-6 p-6" as="section">
        <h2 className="mb-1 flex items-center gap-2 text-base"><Sparkles size={16} strokeWidth={1.5} className="text-teal" aria-hidden /> AI Mentor Suggestion</h2>
        <p className="mb-3"><Badge tone="blue">Advisory · not an automated check</Badge></p>
        <p className="mb-4 max-w-2xl text-sm text-text-2">Sends your explanation, evidence description and rubric to the mentor service. The model cannot open your link or run your project, so it judges what you wrote.</p>
        {state.settings.demoMode ? (
          <p className="text-sm text-warn">Demo mode is on, so AI feedback is unavailable. Turn it off in Settings to use the live mentor.</p>
        ) : aiState === 'loading' ? (
          <div role="status" aria-label="Requesting AI feedback" className="space-y-2"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-4 w-1/2" /><p className="pt-1 text-[13px] text-text-3">Waiting for the model. This can take up to a minute.</p></div>
        ) : (
          <>
            {aiState === 'error' && aiError && (
              <div role="alert" className="mb-4 rounded-card border border-[rgba(239,107,107,0.35)] bg-[rgba(239,107,107,0.06)] p-4 text-sm">
                <p className="font-medium">AI feedback failed</p>
                <p className="mt-1 text-text-2">{mentorFeedbackMessage(aiError)}</p>
                {aiError === 'login_required' && <a href="/account" className="mt-2 inline-flex min-h-9 items-center text-accent underline">Sign in</a>}
              </div>
            )}
            <label className="mb-3 block text-sm">
              <input type="checkbox" checked={allowedSubmission === sub.id} onChange={e => setAllowedSubmission(e.target.checked ? sub.id : null)} /> Allow AI review of this version’s explanation, evidence description, AI-use note, checklist and challenge details. Files stay here. <a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy</a>
            </label>
            <Button disabled={allowedSubmission !== sub.id} onClick={askAi}>{aiState === 'error' ? <><RotateCcw size={14} aria-hidden /> Retry</> : ev.ai ? 'Ask again' : 'Get AI feedback'}</Button>
          </>
        )}
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        {canAct && (
          <>
            {!effective.passed && <Button variant="primary" size="lg" disabled>Mark complete</Button>}
            <Button size="lg" onClick={() => { requestRevision(c.id); nav(`/workspace/${c.id}`) }}>Revise project</Button>
            {!effective.passed && <p className="text-sm text-text-3">Completion unlocks once the result meets the rubric.</p>}
          </>
        )}
        {p.status === 'revision' && <ButtonLink to={`/workspace/${c.id}`} variant="primary" size="lg">Continue revising</ButtonLink>}
        {p.status === 'in_progress' && <ButtonLink to={`/workspace/${c.id}`} variant="primary" size="lg">Back to workspace</ButtonLink>}
        {p.status === 'completed' && <><ButtonLink to={`/portfolio/${c.id}`} variant="primary" size="lg">View in portfolio</ButtonLink><ButtonLink to="/journey">Open learning path</ButtonLink></>}
      </div>

      {canAct && effective.passed && <Card className="sp-completion" as="section">
        <div className="sp-completion-mark"><BadgeCheck size={19} aria-hidden /> Rubric met · {formatDate(sub.submittedAt)}</div>
        <h2>{c.title}</h2>
        <p className="mb-4 text-sm text-text-2">Completed the rubric in {sub.version} attempt{sub.version === 1 ? '' : 's'}. Save your proof to My Evidence when you’re ready.</p>
        {changes.length > 0 && <div className="mb-4">
          <h3 className="mb-2 text-sm">What changed between Attempt #{first.version} and #{sub.version}</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm text-text-2">{changes.map(change => <li key={change}>{change}</li>)}</ul>
        </div>}
        <label htmlFor="sp-reflection" className="mb-2 block text-sm">Short reflection (saved with your proof)</label>
        <TextArea id="sp-reflection" value={reflection} onChange={event => setReflection(event.target.value)} rows={3} maxLength={STITCH_REFLECTION_LIMIT}
          placeholder="What changed in your approach, and what would you try next?" />
        {first.version !== sub.version && <details className="sp-review-breakdown">
          <summary className="cursor-pointer text-sm">Preview before &amp; after</summary>
          <div className="sp-comparison mt-3">
            <article><h3>First Attempt</h3><pre>{stitchSourceText(first)}</pre></article>
            <article><h3>Revised Solution</h3><pre>{stitchSourceText(sub)}</pre></article>
          </div>
        </details>}
        <div className="sp-actions"><Button variant="primary" size="lg" onClick={() => setConfirm(true)}>Mark complete</Button>
          <p className="sp-caption">Saves proof to My Evidence in this browser.</p>
        </div>
      </Card>}

      <ConfirmDialog open={confirm} title="Mark this challenge complete?" confirmLabel="Mark complete"
        body="It will be added to your portfolio. You choose its visibility there, and it starts as part of your portfolio summary."
        onCancel={() => setConfirm(false)}
        onConfirm={() => { complete(c.id, reflection); setConfirm(false); toast('Added to your portfolio'); nav(`/portfolio/${c.id}`) }} />
    </div>
  )
}
