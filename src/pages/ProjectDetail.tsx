import { useEffect, useId, useRef, useState } from 'react'
import { EvidenceFiles } from '../components/EvidenceFiles'
import { useLocation, useParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import { getChallenge, getDomain, getSubskill } from '../data'
import { useApp } from '../store/AppStore'
import { effectiveResult, latestResult } from '../lib/progress'
import { formatDate } from '../lib/utils'
import type { Visibility } from '../types'
import { Badge, Button, ButtonLink, Card, EmptyState, ErrorState, ProgressBar } from '../components/ui'
import { useToast } from '../components/Toast'
import { readStitchSource, stitchChanges, stitchSourceText } from '../lib/StitchPractice'
import './StitchPractice.css'

export default function ProjectDetail() {
  const { id } = useParams()
  const { hash } = useLocation()
  const comparisonRef = useRef<HTMLElement>(null)
  useEffect(() => {
    if (hash !== '#comparison') return
    const frame = requestAnimationFrame(() => {
      comparisonRef.current?.scrollIntoView({ block: 'start' })
      comparisonRef.current?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
  }, [id, hash])
  const { state, setVisibility } = useApp()
  const [evidenceVersion, setEvidenceVersion] = useState<number | null>(null)
  const evidenceSelect = useId()
  const toast = useToast()
  const c = getChallenge(id)
  const p = c && state.progress[c.id]

  if (!c) return <ErrorState title="Project not found" action={<ButtonLink to="/portfolio" variant="primary">Back to portfolio</ButtonLink>} />
  if (!p || p.status !== 'completed') {
    return <EmptyState title="This project is not complete yet" body="Only completed challenges appear in the portfolio." action={<ButtonLink to={`/challenges/${c.id}`} variant="primary">Open challenge</ButtonLink>} />
  }
  const last = latestResult(p)
  if (!last) return <ErrorState title="Submission data is missing" body="This project has no saved submission." action={<ButtonLink to="/portfolio">Back to portfolio</ButtonLink>} />
  const { submission: s, result: r } = last
  const attachedVersion = p.submissions.some(sub => sub.version === evidenceVersion) ? evidenceVersion! : s.version
  const domain = getDomain(c.domainId)
  const first = p.submissions[0]
  const priorRules = p.evaluations[first.id]?.rules
  const finalRules = last.evaluation.rules
  const changes = stitchChanges(first, s)
  const setV = (v: Visibility) => { setVisibility(c.id, v); toast(v === 'portfolio' ? 'Included in portfolio summary' : 'Marked private') }

  return (
    <div className="stitch-practice sp-review">
      <ButtonLink to="/portfolio" variant="ghost" size="sm" className="no-print -ml-3 mb-4"><ArrowLeft size={14} aria-hidden /> My Evidence</ButtonLink>
      <ButtonLink to="/journey" variant="ghost" size="sm" className="no-print mb-4">Open learning path</ButtonLink>

      <header className="sp-review-header flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl">
          <p className="mb-3 text-[13px] text-text-3">{domain?.name} · {getSubskill(c.domainId, c.subskillId)?.name} · {c.level}</p>
          <h1 className="text-[28px] leading-[1.15] sm:text-[32px]">{c.title}</h1>
          <p className="mt-3 text-text-2">Completed {p.completedAt ? formatDate(p.completedAt) : ''} · {p.submissions.length} version{p.submissions.length === 1 ? '' : 's'}</p>
        </div>
        <div className="text-right">
          <p className="tabular text-[44px] font-medium leading-none">{r.percent}<span className="text-xl text-text-3">%</span></p>
          <Badge className="mt-2" tone={r.kind === 'ai' ? 'teal' : 'neutral'}>{r.kind === 'ai' ? 'AI feedback' : 'Rule-based check'}</Badge>
        </div>
      </header>

      <section ref={comparisonRef} id="comparison" tabIndex={-1} aria-labelledby="comparison-title" className="mb-6 scroll-mt-20">
        <h2 id="comparison-title" className="mb-3 text-lg">Before &amp; after</h2>
        {first.version !== s.version ? <div className="sp-comparison">
          <Card as="article">
            <h2>First Attempt</h2>
            <p className="sp-caption">Attempt #{first.version} · {formatDate(first.submittedAt)}</p>
            {priorRules && <Badge className="mt-2" tone={priorRules.passed ? 'green' : 'amber'}>Rule-based: {priorRules.percent}%</Badge>}
            <pre aria-label="First attempt snapshot">{stitchSourceText(first)}</pre>
            {!!priorRules?.gaps.length && <div><h3 className="mb-1 text-sm">Feedback received</h3><ul className="list-disc space-y-1 pl-4 text-sm text-text-2">{priorRules.gaps.map((gap, index) => <li key={index}>{gap}</li>)}</ul></div>}
          </Card>
          <Card as="article">
            <h2>Revised Solution</h2>
            <p className="sp-caption">Attempt #{s.version} · {formatDate(s.submittedAt)}</p>
            <Badge className="mt-2" tone={finalRules.passed ? 'green' : 'amber'}>Rule-based: {finalRules.percent}%</Badge>
            <pre aria-label="Revised attempt snapshot">{stitchSourceText(s)}</pre>
            {changes.length > 0 && <div><h3 className="mb-1 text-sm">What changed</h3><ul className="list-disc space-y-1 pl-4 text-sm text-text-2">{changes.map(change => <li key={change}>{change}</li>)}</ul></div>}
          </Card>
        </div> : <Card className="mb-4 p-4" as="article"><p className="text-sm text-text-2">One attempt was saved. A side-by-side comparison needs two submitted attempts.</p>
          {readStitchSource(s.practiceSource) && <div className="sp-comparison mt-2"><pre aria-label="Submitted attempt snapshot">{stitchSourceText(s)}</pre></div>}
        </Card>}
        <Card className="print-card p-4" as="article">
          <h2 className="mb-2 text-base">Learner Reflection</h2>
          {p.practiceReflection ? <p className="whitespace-pre-wrap break-words text-text-2">{p.practiceReflection}</p> : <p className="text-sm text-text-3">No reflection was saved for this project.</p>}
        </Card>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <Card className="print-card p-6" as="section">
            <h2 className="mb-2 text-base">Objective</h2>
            <p className="text-text-2">{c.objective}</p>
            <h2 className="mb-2 mt-6 text-base">What I built and how</h2>
            <p className="whitespace-pre-wrap text-text-2">{s.explanation}</p>
          </Card>

          <Card className="print-card p-6" as="section">
            <h2 className="mb-4 text-base">Evidence</h2>
            {s.url && <p className="mb-3"><a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 break-all text-accent-strong hover:underline">{s.url}<ExternalLink size={14} aria-hidden /></a></p>}
            {s.evidence ? <p className="whitespace-pre-wrap text-text-2">{s.evidence}</p> : <p className="text-sm text-text-3">No evidence description was written.</p>}
            <div className="no-print">
              {p.submissions.length > 1 && <label htmlFor={evidenceSelect} className="mt-4 block text-sm text-text-2">
                Which version's files do you want to view?
                <select id={evidenceSelect} className="field mt-2 block w-full max-w-xs p-2" value={attachedVersion}
                  onChange={e => setEvidenceVersion(Number(e.target.value))}>
                  {p.submissions.map(sub => <option key={sub.id} value={sub.version}>Version {sub.version}</option>)}
                </select>
              </label>}
              <EvidenceFiles key={`${c.id}:${attachedVersion}`} challenge={c.id} version={attachedVersion} />
            </div>
            <h3 className="mb-1 mt-6 text-sm text-text">Deliverables</h3>
            <ul className="space-y-1 text-sm text-text-2">{c.deliverables.map((d) => <li key={d.id}>{s.deliverablesDone.includes(d.id) ? 'Done' : 'Not done'}: {d.label}</li>)}</ul>
            <h3 className="mb-1 mt-6 text-sm text-text">AI-use disclosure</h3>
            <p className="text-sm text-text-2">{s.aiUse.used ? `Used ${s.aiUse.tools}. ${s.aiUse.how}` : 'No AI was used for this project.'}</p>
          </Card>

          <Card className="print-card p-6" as="section">
            <h2 className="mb-4 text-base">Rubric feedback</h2>
            <ul className="space-y-5">
              {c.criteria.map((rc) => {
                const res = r.criteria.find((x) => x.id === rc.id)
                return (
                  <li key={rc.id}>
                    <p className="mb-1.5 flex justify-between gap-3 text-text"><span>{rc.label}</span><span className="tabular font-mono text-sm text-text-2">{res?.score ?? 0}/4</span></p>
                    <ProgressBar label={`${rc.label} score`} value={((res?.score ?? 0) / 4) * 100} tone="green" />
                    {res?.comment && <p className="mt-1.5 text-sm text-text-2">{res.comment}</p>}
                  </li>
                )
              })}
            </ul>
            {r.strengths.length > 0 && <><h3 className="mb-1 mt-6 text-sm text-text">Strengths</h3><ul className="list-disc space-y-1 pl-5 text-sm text-text-2">{r.strengths.map((x, i) => <li key={i}>{x}</li>)}</ul></>}
            {r.suggestions.length > 0 && <><h3 className="mb-1 mt-6 text-sm text-text">Suggestions</h3><ul className="list-disc space-y-1 pl-5 text-sm text-text-2">{r.suggestions.map((x, i) => <li key={i}>{x}</li>)}</ul></>}
            <p className="mt-6 text-[13px] leading-5 text-text-3">{r.note} Not an official certification.</p>
          </Card>
        </div>

        <div className="no-print space-y-6">
          <Card className="p-6" as="section">
            <fieldset>
              <legend className="mb-1 text-base">Visibility</legend>
              <p className="mb-4 text-[13px] leading-5 text-text-3">Controls whether this project is in the portfolio summary you copy or print. This does not publish your project or create a public link.</p>
              {([['portfolio', 'Include in portfolio summary'], ['private', 'Private, keep it to myself']] as const).map(([v, l]) => (
                <label key={v} className="mb-2 flex cursor-pointer items-center gap-3"><input type="radio" name="vis" className="size-4 accent-accent" checked={p.visibility === v} onChange={() => setV(v)} /> {l}</label>
              ))}
            </fieldset>
          </Card>
          <Card className="p-6" as="section">
            <h2 className="mb-3 text-base">Version history</h2>
            <ul className="space-y-2 text-sm">
              {p.submissions.map((sub) => {
                const res = effectiveResult(p.evaluations[sub.id])
                return <li key={sub.id} className="flex justify-between gap-3 text-text-2"><span>Version {sub.version}</span><span className="font-mono text-xs text-text-3">{res?.percent ?? 0}% · {formatDate(sub.submittedAt)}</span></li>
              })}
            </ul>
          </Card>
          <Button onClick={() => window.print()}>Print this project</Button>
        </div>
      </div>
    </div>
  )
}
