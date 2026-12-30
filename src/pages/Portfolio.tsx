import { usePilotResults } from '../lib/usePilotResults'
import { assessPilot } from '../lib/webPilot'
import { Link } from 'react-router-dom'
import { ArrowRight, Download, FolderOpen } from 'lucide-react'
import { getChallenge, getDomain, getSubskill } from '../data'
import { useApp } from '../store/AppStore'
import { latestResult } from '../lib/progress'
import { formatDate } from '../lib/utils'
import { Badge, Button, ButtonLink } from '../components/ui'
import { useToast } from '../components/Toast'
import './StitchOverview.css'

export default function Portfolio() {
  const { state } = useApp()
  const results = usePilotResults()
  const pilot = results?.filter(item => item.proof) ?? []
  const toast = useToast()
  const saved = Object.values(state.progress)
    .filter(p => p.status === 'completed' && getChallenge(p.challengeId))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const included = saved.filter(p => p.visibility === 'portfolio')
  const name = state.settings.displayName.trim()
  const entries = included.flatMap(p => {
    const c = getChallenge(p.challengeId)
    const last = latestResult(p)
    return c ? [{
      title: c.title, skill: getSubskill(c.domainId, c.subskillId)?.name ?? c.subskillId,
      challengeId: c.id, level: c.level, completedAt: p.completedAt ?? null,
      attempts: p.submissions.length, score: last?.result.percent ?? null, feedbackKind: last?.result.kind ?? null,
      projectUrl: last?.submission.url || null, explanation: last?.submission.explanation ?? '',
      evidence: last?.submission.evidence ?? '', aiUse: last?.submission.aiUse ?? null,
    }] : []
  })

  function markdown() {
    const lines = [`# ${name ? `${name}'s` : 'My'} DELETUTO evidence`, '', 'Practice evaluations, not official certification.']
    for (const e of entries) {
      lines.push('', `## ${e.title}`, `${e.level} · ${e.skill}`)
      if (e.completedAt) lines.push(`Completed: ${formatDate(e.completedAt)}`)
      if (e.score !== null) lines.push(`Score: ${e.score}% (${e.feedbackKind === 'ai' ? 'AI feedback' : 'rule-based check'})`)
      if (e.projectUrl) lines.push(`Project: ${e.projectUrl}`)
      if (e.aiUse) lines.push(`AI use: ${e.aiUse.used ? `${e.aiUse.tools}. ${e.aiUse.how}` : 'none'}`)
      if (e.explanation) lines.push('', e.explanation)
      if (e.evidence) lines.push('', 'Evidence', e.evidence)
    }
    return lines.join('\n')
  }

  function download(format: 'md' | 'json') {
    const text = format === 'md' ? markdown() : JSON.stringify({ format: 'doloop-evidence', version: 1, displayName: name, projects: entries }, null, 2)
    const url = URL.createObjectURL(new Blob([text], { type: format === 'md' ? 'text/markdown;charset=utf-8' : 'application/json' }))
    const link = document.createElement('a')
    link.download = `deletuto-evidence-${new Date().toISOString().slice(0, 10)}.${format}`
    link.href = url
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function copy() {
    try { await navigator.clipboard.writeText(markdown()); toast('Portfolio summary copied') }
    catch { toast('Copy was blocked by the browser') }
  }

  return <div className="stitch-overview stitch-evidence">
    <header className="st-intro"><p className="st-eyebrow">Portfolio of Improvement</p><h1>My Evidence</h1>
      <p className="st-muted st-reading">Saved locally in this browser. Export projects you’ve marked for your portfolio as Markdown or JSON. Private projects and attachments are not included.</p></header>
    {!!included.length && <details className="st-panel st-detail no-print">
      <summary><Download size={16} className="mr-2 inline" aria-hidden />Export Evidence Archive</summary>
      <div className="st-chipbar"><Button onClick={() => download('json')}>Download JSON</Button><Button onClick={() => download('md')}>Download Markdown</Button><Button onClick={copy}>Copy summary</Button><Button onClick={() => window.print()}>Print</Button></div>
    </details>}
    {!results && <p role="alert">Could not read web practice history. Keep your browser data and try again.</p>}
    {!!pilot.length && <section className="st-stack no-print" aria-label="Web Pilot evidence">
      <h2>Web Pilot</h2>
      <ul className="st-evidence-grid">{pilot.map(({ task, record, proof }) => proof && (
        <li className="st-panel" key={task.id}>
          <div className="st-row-head"><p className="st-eyebrow">Web development</p>
            <Badge tone="green">{record.submitted ? 'Submitted' : 'Passed local checks'}</Badge></div>
          <h2>{task.title}</h2>
          <p className="st-muted">{assessPilot(task, proof).score}/100 · {formatDate(proof.at)}</p>
          <details><summary className="cursor-pointer">View saved code</summary>
            <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-all text-sm">{proof.html}{'\n'}{proof.css}</pre>
          </details>
          <Link className="st-action" to={'/web-pilot/' + task.id}>{record.submitted ? 'Review task' : 'Review and submit'} <ArrowRight size={14} aria-hidden /></Link>
        </li>
      ))}</ul>
    </section>}
    {!saved.length ? pilot.length || !results ? null : <section className="st-panel st-empty" aria-labelledby="evidence-empty">
      <span className="st-distinct"><FolderOpen size={21} aria-hidden /></span><h2 id="evidence-empty">No evidence saved yet</h2>
      <p className="st-muted">Complete a challenge to save your work, feedback, and revision history here.</p>
      <ButtonLink to="/challenges" variant="primary">Browse challenges <ArrowRight size={15} aria-hidden /></ButtonLink>
    </section> : <section className="st-stack" aria-label="All saved projects"><h2>All saved projects</h2><ul className="st-evidence-grid">
      {saved.map(p => {
        const c = getChallenge(p.challengeId)!
        const last = latestResult(p)
        const hasRevision = p.submissions.length > 1
        return <li key={c.id} className={`st-panel print-card${p.visibility === 'private' ? ' no-print' : ''}`}>
          <div className="st-row-head"><p className="st-eyebrow st-accent">{getDomain(c.domainId)?.name}</p><Badge tone={p.visibility === 'portfolio' ? 'green' : 'neutral'}>{p.visibility === 'portfolio' ? 'Proof saved' : 'Private proof'}</Badge></div>
          <h2>{c.title}</h2>
          {last?.submission.explanation && <p className="st-muted st-reading break-words">{last.submission.explanation}</p>}
          <div className="st-panel-footer"><p className="st-kbd">{p.submissions.length} {p.submissions.length === 1 ? 'attempt' : 'attempts'}{p.completedAt ? ` · ${formatDate(p.completedAt)}` : ''}</p>
            <Link className="st-action" to={`/portfolio/${c.id}${hasRevision ? '#comparison' : ''}`}>{hasRevision ? 'Compare attempts' : 'View proof'} <ArrowRight size={14} aria-hidden /><span className="sr-only">: {c.title}</span></Link></div>
        </li>
      })}
    </ul></section>}
  </div>
}
