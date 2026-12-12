import { SourceCheck } from '../components/SourceCheck'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Lightbulb, Send } from 'lucide-react'
import { getChallenge } from '../data'
import { useApp } from '../store/AppStore'
import { latestResult, latestSubmission } from '../lib/progress'
import { formatDate } from '../lib/utils'
import { Badge, Button, ButtonLink, Card, EmptyState, ErrorState, ProgressBar, Tabs, TextArea } from '../components/ui'
import { LoopStages } from '../components/LoopStages'
import { MentorChat } from '../components/MentorChat'
import { StatusBadge } from '../components/StatusBadge'
import { cn } from '../lib/utils'
import { TRIAGE_CHALLENGE_ID } from '../lib/triageLab'
import { VIDEO_CHALLENGE_ID } from '../lib/videoCheck'
import { VideoCheck } from '../components/VideoCheck'
import { DataPracticeCheck } from '../components/DataPracticeCheck'
import { exercises } from '../lib/dataPractice'
import { DebugJournal } from '../components/DebugJournal'
import { TriageLab } from '../components/TriageLab'

type Tab = 'brief' | 'steps' | 'deliverables' | 'hints' | 'triage' | 'data-check' | 'video-check' | 'source-check'

export default function Workspace() {
  const { id } = useParams()
  const nav = useNavigate()
  const { state, startChallenge, toggleStep, setNotes, revealHint, saveTriageRun, saveDraft, saveSourceCheck, addDebugEntry, removeDebugEntry } = useApp()
  const [tab, setTab] = useState<Tab>('brief')
  const c = getChallenge(id)
  const p = c && state.progress[c.id]

  if (!c) return <ErrorState title="Challenge not found" action={<ButtonLink to="/challenges" variant="primary">Browse challenges</ButtonLink>} />
  if (!p) {
    return (
      <EmptyState
        title="Start this challenge to open its workspace"
        body="Starting creates a private workspace in this browser with your steps, notes and mentor chat."
        action={<><Button variant="primary" onClick={() => { startChallenge(c.id) }}>Start challenge</Button><ButtonLink to={`/challenges/${c.id}`}>Read the brief first</ButtonLink></>}
      />
    )
  }

  const last = latestResult(p)
  const triage = c.id === TRIAGE_CHALLENGE_ID
  const dataCheck = !!exercises[c.id]
  const videoCheck = c.id === VIDEO_CHALLENGE_ID
  const hintCount = c.hints.length
  const activeTab = (tab === 'triage' && !triage) || (tab === 'data-check' && !dataCheck) || (tab === 'hints' && !hintCount) || ((tab === 'video-check' || tab === 'source-check') && !videoCheck) ? 'brief' : tab
  const priorSubmission = latestSubmission(p)
  const draft = p.draft ?? (priorSubmission && {
    url: priorSubmission.url, explanation: priorSubmission.explanation, evidence: priorSubmission.evidence,
    aiUse: priorSubmission.aiUse, deliverablesDone: priorSubmission.deliverablesDone, selfScores: priorSubmission.selfScores,
  })
  const locked = p.status === 'submitted' || p.status === 'completed'
  const pct = (p.stepsDone.length / c.steps.length) * 100

  return (
    <>
      <ButtonLink to={`/challenges/${c.id}`} variant="ghost" size="sm" className="-ml-3 mb-4"><ArrowLeft size={14} aria-hidden /> Challenge details</ButtonLink>

      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 max-w-3xl">
          <h1 className="text-[26px] leading-8 sm:text-[30px] sm:leading-9">{c.title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-4"><LoopStages status={p.status} /><StatusBadge status={p.status} /></div>
        </div>
        {!locked && (
          <Button variant="primary" onClick={() => nav(`/submit/${c.id}`)}><Send size={16} aria-hidden /> Submit project</Button>
        )}
      </header>

      {p.status === 'submitted' && (
        <Card className="mb-6 flex flex-wrap items-center justify-between gap-3 p-4"><p className="text-text-2">Version {p.submissions.length} is submitted and waiting on your review.</p><ButtonLink to={`/evaluation/${c.id}`} variant="primary" size="sm">View evaluation</ButtonLink></Card>
      )}
      {p.status === 'completed' && (
        <Card className="mb-6 flex flex-wrap items-center justify-between gap-3 p-4"><p className="text-text-2">Completed {p.completedAt ? formatDate(p.completedAt) : ''}. The workspace is read-only.</p><ButtonLink to={`/portfolio/${c.id}`} variant="primary" size="sm">Open in portfolio</ButtonLink></Card>
      )}
      {p.status === 'revision' && last && (
        <Card className="mb-6 border-warn/35 p-5" as="section">
          <h2 className="mb-1 text-base">Revision {p.submissions.length + 1}: what to improve</h2>
          <p className="mb-3 text-[13px] text-text-3">From the feedback on version {last.submission.version}.</p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-text-2">
            {[...last.result.gaps, ...last.result.suggestions].slice(0, 6).map((g, i) => <li key={i}>{g}</li>)}
          </ul>
        </Card>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_440px]">
        <div className="min-w-0 space-y-6">
          <Card as="section">
            <div className="px-3"><Tabs<Tab> idPrefix="ws" value={activeTab} onChange={setTab} tabs={[
              { value: 'brief', label: 'Brief' }, ...(triage ? [{ value: 'triage' as const, label: 'AI response check' }] : []), { value: 'steps', label: `Steps ${p.stepsDone.length}/${c.steps.length}` },
              { value: 'deliverables', label: 'Deliverables' }, ...(hintCount ? [{ value: 'hints' as const, label: `Hints ${p.hintsRevealed}/${hintCount}` }] : []),
              ...(dataCheck ? [{ value: 'data-check' as const, label: 'Dataset check' }] : []),
              ...(videoCheck ? [{ value: 'source-check' as const, label: 'Source check' }, { value: 'video-check' as const, label: 'Video check' }] : []),
            ]} /></div>
            <div id="ws-panel" role="tabpanel" aria-labelledby={`ws-tab-${activeTab}`} className="p-6">
              {activeTab === 'triage' && triage && (
                <TriageLab runs={p.triageRuns} evidence={draft?.evidence ?? ''} locked={locked} submitTo={`/submit/${c.id}`}
                  onRun={saveTriageRun} onEvidence={(evidence) => saveDraft(c.id, { ...draft, evidence })} />
              )}
              {activeTab === 'data-check' && dataCheck && <DataPracticeCheck challengeId={c.id} locked={locked}
                evidence={draft?.evidence ?? ''} onEvidence={evidence => saveDraft(c.id, { ...draft, evidence })} />}
              {activeTab === 'source-check' && videoCheck && <SourceCheck saved={p.sourceCheck} locked={locked} evidence={draft?.evidence ?? ''}
                onSave={saveSourceCheck} onAppend={evidence => saveDraft(c.id, { ...draft, evidence })} />}
              {activeTab === 'video-check' && videoCheck && <VideoCheck />}
              {activeTab === 'brief' && (
                <div className="space-y-5">
                  {videoCheck && <div className="rounded-card border border-ink-line bg-ink-raised p-4">
                    <p className="mb-3 text-sm leading-6 text-text-2">Log the original source for one claim before editing. Then check whether your exported clip is vertical and 25–35 seconds without uploading it.</p>
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" onClick={() => { setTab('source-check'); document.getElementById('ws-tab-source-check')?.focus() }}>Open source check</Button>
                      <Button size="sm" onClick={() => { setTab('video-check'); document.getElementById('ws-tab-video-check')?.focus() }}>Open video check</Button>
                    </div>
                  </div>}
                  {dataCheck && <div className="rounded-card border border-ink-line bg-ink-raised p-4">
                    <p className="mb-3 text-sm text-text-2">{hintCount ? 'Try your own method before looking at the optional hint.' : 'This transfer stage has no written hints. Try your own method first.'} Then check your numbers and choice.</p>
                    <Button size="sm" onClick={() => { setTab('data-check'); document.getElementById('ws-tab-data-check')?.focus() }}>Open dataset check</Button>
                  </div>}
                  {triage && <div className="rounded-card border border-ink-line bg-ink-raised p-4">
                    <p className="mb-3 text-sm leading-6 text-text-2">Test your AI response on six customer messages. Compare what changed between attempts.</p>
                    <Button size="sm" onClick={() => { setTab('triage'); document.getElementById('ws-tab-triage')?.focus() }}>Open AI response check</Button>
                  </div>}
                  <div><h2 className="mb-1.5 text-base">Context</h2><p className="text-text-2">{c.context}</p></div>
                  <div><h2 className="mb-1.5 text-base">Objective</h2><p className="text-text-2">{c.objective}</p></div>
                  <div><h2 className="mb-2 text-base">How you will be judged</h2>
                    <ul className="space-y-1.5 text-sm text-text-2">{c.criteria.map((r) => <li key={r.id}><span className="text-text">{r.label}</span> ({r.weight}%): {r.description}</li>)}</ul>
                  </div>
                </div>
              )}
              {activeTab === 'steps' && (
                <div>
                  <div className="mb-5 max-w-sm"><ProgressBar label="Steps completed" value={pct} /></div>
                  <ol className="space-y-3">
                    {c.steps.map((s, i) => {
                      const done = p.stepsDone.includes(s.id)
                      return (
                        <li key={s.id}>
                          <label className={cn('flex cursor-pointer gap-3 rounded-card border p-4 transition-colors duration-150', done ? 'border-accent/40 bg-ink-raised' : 'border-ink-line hover:border-ink-lineStrong', locked && 'cursor-default')}>
                            <input type="checkbox" checked={done} disabled={locked} onChange={() => toggleStep(c.id, s.id)} className="mt-1 size-4 accent-accent" />
                            <span><span className="block text-text"><span className="tabular mr-2 font-mono text-[13px] text-text-3">{i + 1}</span>{s.title}</span><span className="mt-1 block text-sm text-text-2">{s.detail}</span></span>
                          </label>
                        </li>
                      )
                    })}
                  </ol>
                </div>
              )}
              {activeTab === 'deliverables' && (
                <div>
                  <p className="mb-4 text-sm text-text-2">Collect these before you submit. You will confirm each one on the submission form.</p>
                  <ul className="space-y-3">{c.deliverables.map((d) => <li key={d.id} className="rounded-card border border-ink-line p-4"><p className="text-text">{d.label}</p><p className="text-sm text-text-2">{d.detail}</p></li>)}</ul>
                </div>
              )}
              {activeTab === 'hints' && (
                <div>
                  <p className="mb-4 text-sm text-text-2">Written hints are optional. Using them does not affect your score. The mentor's Hint button gives hints tied to your own work.</p>
                  <ol className="space-y-3">
                    {c.hints.slice(0, p.hintsRevealed).map((h, i) => (
                      <li key={i} className="rounded-card border border-ink-line bg-ink-raised p-4 text-sm"><Badge tone="teal">Hint {i + 1}</Badge><p className="mt-2 text-text-2">{h}</p></li>
                    ))}
                  </ol>
                  {p.hintsRevealed < hintCount ? (
                    <Button className="mt-4" disabled={locked} onClick={() => revealHint(c.id)}><Lightbulb size={16} aria-hidden /> Reveal hint {p.hintsRevealed + 1} of {hintCount}</Button>
                  ) : <p className="mt-4 flex items-center gap-2 text-sm text-text-3"><Check size={14} aria-hidden /> All written hints revealed.</p>}
                </div>
              )}
            </div>
          </Card>

          <Card className="p-6" as="section">
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <h2 className="text-base"><label htmlFor="notes">Working notes</label></h2>
              <span className="font-mono text-xs text-text-3">Saved in this browser · {formatDate(p.updatedAt, true)}</span>
            </div>
            <TextArea id="notes" value={p.notes} disabled={p.status === 'completed'} onChange={(e) => setNotes(c.id, e.target.value)} rows={7} maxLength={8000}
              placeholder="Links, drafts, test results, questions for later. Notes stay on this device." />
          </Card>
          <DebugJournal key={c.id} entries={p.debugJournal} locked={locked}
            onAdd={input => addDebugEntry(c.id, input)} onRemove={entryId => removeDebugEntry(c.id, entryId)} />
        </div>

        <Card className="h-fit xl:sticky xl:top-20" as="section">
          <div className="flex items-center justify-between gap-3 border-b border-ink-line px-4 py-3">
            <h2 className="text-base">AI Mentor</h2>
            <Link to={`/mentor?challenge=${c.id}`} className="text-[13px] text-text-3 hover:text-text">Open full page</Link>
          </div>
          <MentorChat chatKey={c.id} challenge={c} />
        </Card>
      </div>
    </>
  )
}
