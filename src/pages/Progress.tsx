import { useEffect, useState } from 'react'
import { PILOT_KEY, readPilotData, webTasks } from '../lib/webPilot'
import { Link } from 'react-router-dom'
import { ArrowRight, ChartNoAxesColumnIncreasing } from 'lucide-react'
import { challenges, domains, getChallenge } from '../data'
import { useApp } from '../store/AppStore'
import { guidedDestination } from '../lib/guided'
import { formatDate } from '../lib/utils'
import { ButtonLink, ProgressBar } from '../components/ui'
import { StatusBadge } from '../components/StatusBadge'
import './StitchOverview.css'

const labels = { started: 'Started', submitted: 'Submitted', revision: 'Revision requested', completed: 'Completed' } as const

function readPilotSummary() {
  try {
    const saved = readPilotData(localStorage.getItem(PILOT_KEY))
    const tasks = webTasks.filter(task => saved[task.id])
    return { tasks, attempts: tasks.reduce((total, task) => total + saved[task.id].count, 0) }
  } catch { return null }
}

function WebPracticeSummary() {
  const [summary, setSummary] = useState(readPilotSummary)
  useEffect(() => {
    function refresh(event: StorageEvent) {
      if (event.key === PILOT_KEY || event.key === null) setSummary(readPilotSummary())
    }
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [])
  if (summary?.attempts === 0) return null
  return <section className="st-panel st-stack" aria-label="Web practice history">
    <h2>Web development practice</h2>
    {summary ? <>
      <p>{summary.tasks.length} of {webTasks.length} tasks attempted · {summary.attempts} saved {summary.attempts === 1 ? 'attempt' : 'attempts'}</p>
      <ul className="st-list">{summary.tasks.map(task => <li key={task.id}>
        <Link className="inline-block py-2 text-accent underline" to={'/web-pilot/' + task.id}>{task.title}</Link>
      </li>)}</ul>
    </> : <p role="alert">Web practice history could not be read. Keep your browser data and try again.</p>}
    <Link className="text-accent underline" to="/web-pilot">Review web practice checks</Link>
  </section>
}

export default function Progress() {
  const { state } = useApp()
  const records = Object.values(state.progress).filter(p => getChallenge(p.challengeId))
  const submitted = records.reduce((n, p) => n + p.submissions.length, 0)
  const revised = records.reduce((n, p) => n + p.submissions.filter(s => s.version > 1).length, 0)
  const proofs = records.filter(p => p.status === 'completed')
  const events = records.flatMap(p => p.events.map(e => ({ ...e, record: p }))).sort((a, b) => b.at.localeCompare(a.at))
  const areas = domains.map(d => ({ domain: d, total: challenges.filter(c => c.domainId === d.id).length,
    done: proofs.filter(p => getChallenge(p.challengeId)?.domainId === d.id).length }))
  return <div className="stitch-overview">
    <header className="st-intro"><p className="st-eyebrow">Personal Improvement</p><h1>Progress</h1><p className="st-muted">See the attempts, revisions, and evidence you saved in this browser.</p></header>
    <WebPracticeSummary />
    {!records.length ? <section className="st-panel st-empty" aria-labelledby="progress-empty">
      <span className="st-distinct"><ChartNoAxesColumnIncreasing size={21} aria-hidden /></span>
      <h2 id="progress-empty">No Level 1 or workspace attempts yet</h2>
      <p className="st-muted">Start a Level 1 challenge to see your history here.</p>
      <ButtonLink to="/level-1" variant="primary">Start Level 1 <ArrowRight size={15} aria-hidden /></ButtonLink>
    </section> : <>
      <h2>Workspace totals</h2>
      <section className="st-overview-grid" aria-label="Workspace totals">
        {([['Submitted attempts', submitted], ['Submitted revisions', revised], ['Completed challenges', proofs.length]] as const).map(([label, count]) => <div key={label} className="st-panel"><p className="st-eyebrow">{label}</p><p className="text-2xl font-semibold tabular">{count}</p></div>)}
      </section>
      <div className="st-columns">
        <section className="st-stack">
          <h2>Attempt and revision history</h2>
          <ul className="st-list">{events.map(({ record, ...e }, i) => <li className="st-list-item" key={`${record.challengeId}:${e.type}:${e.at}:${i}`}>
            <div><Link className="font-medium hover:underline" to={guidedDestination(record.challengeId, record.status).to}>{getChallenge(record.challengeId)?.title}</Link>
              <p className="st-muted">{labels[e.type]}{e.version ? ` · Attempt ${e.version}` : ''} · <time dateTime={e.at}>{formatDate(e.at)}</time></p></div>
            <StatusBadge status={record.status} />
          </li>)}</ul>
        </section>
        <section className="st-panel" aria-label="Progress by skill">
          <h2>Completed by skill</h2>
          {areas.filter(a => a.total).map(({ domain, done, total }) => <div className="st-stack" key={domain.id}>
            <div className="st-row-head"><Link className="hover:underline" to={`/explore/${domain.id}`}>{domain.name}</Link><span className="st-kbd">{done}/{total}</span></div>
            <ProgressBar value={100 * done / total} label={`${domain.name} completed`} />
          </div>)}
          <Link className="st-action" to="/portfolio">Review saved evidence <ArrowRight size={14} aria-hidden /></Link>
        </section>
      </div>
    </>}
  </div>
}
