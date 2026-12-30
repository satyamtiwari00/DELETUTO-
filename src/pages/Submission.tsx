import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { EvidenceFiles } from '../components/EvidenceFiles'
import { ArrowLeft } from 'lucide-react'
import { getChallenge } from '../data'
import { useApp } from '../store/AppStore'
import { evaluateRules } from '../lib/evaluation'
import { latestSubmission } from '../lib/progress'
import { cn, isHttpUrl, uid, wordCount } from '../lib/utils'
import type { Submission as SubmissionT } from '../types'
import { readStitchSource } from '../lib/StitchPractice'
import './StitchPractice.css'
import { Button, ButtonLink, Card, EmptyState, ErrorState, Field, PageHeader, TextArea, TextInput } from '../components/ui'

const MIN_WORDS = 40
const SCALE = [[1, 'Not yet'], [2, 'Partly'], [3, 'Solid'], [4, 'Strong']] as const

interface Form {
  url: string
  explanation: string
  evidence: string
  aiUsed: '' | 'no' | 'yes'
  aiTools: string
  aiHow: string
  deliverablesDone: string[]
  selfScores: Record<string, number>
  ack: boolean
}

export default function Submission() {
  const { id } = useParams()
  const nav = useNavigate()
  const { state, saveDraft, submit } = useApp()
  const c = getChallenge(id)
  const p = c && state.progress[c.id]
  const practiceSource = readStitchSource(p?.draft?.practiceSource ?? latestSubmission(p || undefined)?.practiceSource)

  const seed = (): Form => {
    const prev = latestSubmission(p)
    const d = p?.draft
    const src = d ?? prev
    return {
      url: src?.url ?? '', explanation: src?.explanation ?? '', evidence: src?.evidence ?? '',
      aiUsed: src?.aiUse ? (src.aiUse.used ? 'yes' : 'no') : '',
      aiTools: src?.aiUse?.tools ?? '', aiHow: src?.aiUse?.how ?? '',
      deliverablesDone: src?.deliverablesDone ?? [], selfScores: src?.selfScores ?? {}, ack: false,
    }
  }
  const [form, setForm] = useState<Form>(seed)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [evidenceBusy, setEvidenceBusy] = useState(false)
  const summary = useRef<HTMLDivElement>(null)
  const patch = (v: Partial<Form>) => setForm((f) => ({ ...f, ...v }))

  // Autosave the draft on every change. The store debounces the write to storage and
  // flushes it when the tab closes, so a reload never loses the form.
  const first = useRef(true)
  useEffect(() => {
    if (!c || !p || first.current) { first.current = false; return }
    saveDraft(c.id, {
      url: form.url, explanation: form.explanation, evidence: form.evidence,
      aiUse: { used: form.aiUsed === 'yes', tools: form.aiTools, how: form.aiHow },
      deliverablesDone: form.deliverablesDone, selfScores: form.selfScores, practiceSource,
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form])

  if (!c) return <ErrorState title="Challenge not found" action={<ButtonLink to="/challenges" variant="primary">Browse challenges</ButtonLink>} />
  if (!p) return <EmptyState title="Start the challenge before submitting" action={<ButtonLink to={`/challenges/${c.id}`} variant="primary">Open challenge</ButtonLink>} />
  if (p.status === 'submitted') return <EmptyState title="Already submitted" body={`Version ${p.submissions.length} is waiting for your review.`} action={<ButtonLink to={`/evaluation/${c.id}`} variant="primary">View evaluation</ButtonLink>} />
  if (p.status === 'completed') return <EmptyState title="This challenge is complete" action={<ButtonLink to={`/portfolio/${c.id}`} variant="primary">View in portfolio</ButtonLink>} />

  const words = wordCount(form.explanation)
  const version = p.submissions.length + 1

  function validate() {
    const e: Record<string, string> = {}
    const url = form.url.trim()
    if (url && !isHttpUrl(url)) e.url = 'Enter a full link starting with http:// or https://.'
    if (!url && form.evidence.trim().length < 20) e.evidence = 'Add a project link, or describe your evidence in at least 20 characters.'
    if (words < MIN_WORDS) e.explanation = `Write at least ${MIN_WORDS} words (you have ${words}). Explain what you built, how, and what you would improve.`
    if (!form.aiUsed) e.aiUsed = 'Say whether you used AI. Both answers are fine.'
    if (form.aiUsed === 'yes') {
      if (form.aiTools.trim().length < 2) e.aiTools = 'Name the AI tools you used.'
      if (form.aiHow.trim().length < 20) e.aiHow = 'Describe how you used them in at least 20 characters.'
    }
    if (c!.criteria.some((r) => !form.selfScores[r.id])) e.scores = 'Rate yourself on every criterion.'
    if (!form.ack) e.ack = 'Confirm that you understand this is not an official certification.'
    return e
  }

  function onSubmit(ev: React.FormEvent) {
    ev.preventDefault()
    if (evidenceBusy) return
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length) { window.setTimeout(() => summary.current?.focus(), 0); return }
    const sub: SubmissionT = {
      id: uid(), version, url: form.url.trim(), explanation: form.explanation.trim(), evidence: form.evidence.trim(),
      aiUse: { used: form.aiUsed === 'yes', tools: form.aiUsed === 'yes' ? form.aiTools.trim() : '', how: form.aiUsed === 'yes' ? form.aiHow.trim() : '' },
      deliverablesDone: form.deliverablesDone, selfScores: form.selfScores, practiceSource, submittedAt: new Date().toISOString(),
    }
    submit(c!.id, sub, evaluateRules(c!, sub))
    nav(`/evaluation/${c!.id}`)
  }

  const errorList = Object.entries(errors)

  return (
    <div className="stitch-practice sp-review">
      <ButtonLink to={`/workspace/${c.id}`} variant="ghost" size="sm" className="-ml-3 mb-4"><ArrowLeft size={14} aria-hidden /> Back to workspace</ButtonLink>
      <p className="sp-eyebrow">WORKSPACE / SUBMIT ATTEMPT</p>
      <PageHeader title={`Submit: ${c.title}`} subtitle={version > 1 ? `Version ${version}. Your previous answers are filled in so you can edit them.` : 'Describe what you built and how you did it. Check for save warnings before leaving this page.'} />

      {errorList.length > 0 && (
        <div ref={summary} tabIndex={-1} role="alert" className="mb-6 rounded-card border border-[rgba(239,107,107,0.35)] bg-[rgba(239,107,107,0.06)] p-4">
          <p className="mb-2 font-medium">Fix {errorList.length} thing{errorList.length === 1 ? '' : 's'} before submitting</p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-text-2">{errorList.map(([k, m]) => <li key={k}>{m}</li>)}</ul>
        </div>
      )}

      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <Card className="space-y-6 p-6" as="section">
          <h2 className="text-base">Your project</h2>
          {practiceSource && (practiceSource.html || practiceSource.css) && <p className="text-sm text-text-2">Your local HTML and CSS are included in the attempt snapshot. They are not run by the rubric check or sent to the mentor.</p>}
          <Field label="Project link" hint="Repository, hosted page, shared document or folder. Optional if you describe your evidence below." error={errors.url}>
            {(f) => <TextInput {...f} aria-describedby={f.describedBy} aria-invalid={f.invalid} type="url" inputMode="url" value={form.url} onChange={(e) => patch({ url: e.target.value })} placeholder="https://" />}
          </Field>
          <Field label="Written explanation" error={errors.explanation}
            hint={<>What you built, how you approached it, what was hard and what you would improve. <span className={cn('tabular font-mono', words >= MIN_WORDS ? 'text-ok' : '')}>{words}/{MIN_WORDS} words</span></>}>
            {(f) => <TextArea {...f} aria-describedby={f.describedBy} aria-invalid={f.invalid} rows={8} maxLength={4000} value={form.explanation} onChange={(e) => patch({ explanation: e.target.value })} />}
          </Field>
          <EvidenceFiles key={`${c.id}:${version}`} challenge={c.id} version={version} editable onBusy={setEvidenceBusy} />
          <Field label="Evidence description" hint="Screenshots, test results, recordings, quotes or numbers that show the work is real. Say where each can be found." error={errors.evidence}>
            {(f) => <TextArea {...f} aria-describedby={f.describedBy} aria-invalid={f.invalid} rows={4} maxLength={2000} value={form.evidence} onChange={(e) => patch({ evidence: e.target.value })} />}
          </Field>
        </Card>

        <Card className="p-6" as="section">
          <h2 className="mb-1 text-base">Deliverables</h2>
          <p className="mb-4 text-[13px] text-text-3">Tick what you have actually produced. Be accurate: the completeness check uses your selections.</p>
          <ul className="space-y-3">
            {c.deliverables.map((d) => (
              <li key={d.id}>
                <label className="flex cursor-pointer gap-3">
                  <input type="checkbox" className="mt-1 size-4 accent-accent" checked={form.deliverablesDone.includes(d.id)}
                    onChange={() => patch({ deliverablesDone: form.deliverablesDone.includes(d.id) ? form.deliverablesDone.filter((x) => x !== d.id) : [...form.deliverablesDone, d.id] })} />
                  <span><span className="block text-text">{d.label}</span><span className="block text-sm text-text-2">{d.detail}</span></span>
                </label>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-6" as="section">
          <fieldset aria-describedby={errors.aiUsed ? 'ai-err' : undefined}>
            <legend className="mb-1 text-base">AI-use disclosure</legend>
            <p className="mb-4 text-[13px] text-text-3">Using AI is allowed. Hiding it is not. The mentor chat in this workspace counts as AI use.</p>
            <div className="space-y-2">
              {([['no', 'I did not use AI for this project'], ['yes', 'I used AI']] as const).map(([v, l]) => (
                <label key={v} className="flex cursor-pointer items-center gap-3">
                  <input type="radio" name="aiUsed" className="size-4 accent-accent" checked={form.aiUsed === v} onChange={() => patch({ aiUsed: v })} /> {l}
                </label>
              ))}
            </div>
            {errors.aiUsed && <p id="ai-err" className="mt-2 text-[13px] text-bad">{errors.aiUsed}</p>}
            {form.aiUsed === 'yes' && (
              <div className="mt-5 space-y-5">
                <Field label="Which tools" error={errors.aiTools}>{(f) => <TextInput {...f} aria-describedby={f.describedBy} aria-invalid={f.invalid} value={form.aiTools} onChange={(e) => patch({ aiTools: e.target.value })} maxLength={200} />}</Field>
                <Field label="How you used them and what you changed yourself" error={errors.aiHow}>{(f) => <TextArea {...f} aria-describedby={f.describedBy} aria-invalid={f.invalid} rows={3} value={form.aiHow} onChange={(e) => patch({ aiHow: e.target.value })} maxLength={600} />}</Field>
              </div>
            )}
          </fieldset>
        </Card>

        <Card className="p-6" as="section">
          <h2 className="mb-1 text-base">Self-assessment</h2>
          <p className="mb-5 text-[13px] text-text-3">Rate your work against each rubric criterion. A rating of 1 means “Not yet”; a rating of 4 means “Strong”. Your ratings are capped if the completeness checks disagree.</p>
          <div className="space-y-6">
            {c.criteria.map((r) => (
              <fieldset key={r.id}>
                <legend className="text-text">{r.label} <span className="font-mono text-[13px] text-text-3">{r.weight}%</span></legend>
                <p className="mb-2 text-sm text-text-2">{r.description}</p>
                <div className="flex flex-wrap gap-2">
                  {SCALE.map(([n, label]) => {
                    const on = form.selfScores[r.id] === n
                    return (
                      <label key={n} className={cn('cursor-pointer rounded-control border px-3 py-1.5 text-sm transition-colors duration-150 focus-within:outline focus-within:outline-2 focus-within:outline-accent-strong', on ? 'border-accent bg-ink-raised text-text' : 'border-ink-lineStrong text-text-2 hover:text-text')}>
                        <input type="radio" name={`s-${r.id}`} className="sr-only" checked={on} onChange={() => patch({ selfScores: { ...form.selfScores, [r.id]: n } })} />
                        <span className="tabular font-mono">{n}</span> {label}
                      </label>
                    )
                  })}
                </div>
              </fieldset>
            ))}
          </div>
        </Card>

        <div>
          <label className="flex cursor-pointer gap-3">
            <input type="checkbox" className="mt-1 size-4 accent-accent" checked={form.ack} onChange={(e) => patch({ ack: e.target.checked })} aria-invalid={Boolean(errors.ack)} />
            <span className="text-sm text-text-2">I understand this is a practice evaluation. It is not an official certification, and rule-based checks do not read my project.</span>
          </label>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button type="submit" variant="primary" size="lg" disabled={evidenceBusy}>Submit version {version}</Button>
          <ButtonLink to={`/workspace/${c.id}`} size="lg">Keep working</ButtonLink>
        </div>
      </form>
    </div>
  )
}
