import { usePilotResults } from '../lib/usePilotResults'
import { webTasks } from '../lib/webPilot'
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

export default function Progress() {
  const { state } = useApp()
  const results = usePilotResults()
  const pilot = results ?? []
  const attempts = pilot.reduce((n, item) => n + item.record.count, 0)
  const passed = pilot.filter(item => item.proof).length
  const records = Object.values(state.progress).filter(p => getChallenge(p.challengeId))
  const submitted = records.reduce((n, p) => n + p.submissions.length, 0)
  const revised = records.reduce((n, p) => n + p.submissions.filter(s => s.version > 1).length, 0)
  const proofs = records.filter(p => p.status === 'completed')
  const events = records.flatMap(p => p.events.map(e => ({ ...e, record: p }))).sort((a, b) => b.at.localeCompare(a.at))
  const areas = domains.map(d => ({ domain: d, total: challenges.filter(c => c.domainId === d.id).length,
    done: proofs.filter(p => getChallenge(p.challengeId)?.domainId === d.id).length }))
  return <div className="stitch-overview stitch-progress">
    <header className="st-intro"><p className="st-eyebrow">Personal Improvement</p><h1>Progress</h1><p className="st-muted">See the attempts, revisions, and evidence you saved in this browser.</p></header>
    <section className="st-overview-grid" aria-label="Workspace totals">
      {([['Attempts', submitted + attempts], ['Revisions', revised + attempts - pilot.length], ['Completed challenges', proofs.length + passed]] as const).map(([label, count]) => <div key={label} className="st-panel st-stat"><p className="st-eyebrow">{label}</p><p className="text-2xl font-semibold tabular">{count}</p></div>)}
    </section>
    {!results && <p role="alert">Could not read web practice history. Keep your browser data and try again.</p>}
    {!!pilot.length && <section className="st-panel st-stack" aria-label="Web practice history">
      <h2>Web development practice</h2>
      <p>{passed} of {webTasks.length} completed · {pilot.length} attempted</p>
      <ul className="st-list">{pilot.map(({ task, record, latest }) => <li className="st-list-item" key={task.id}>
        <div><Link className="text-accent underline" to={'/web-pilot/' + task.id}>{task.title}</Link>
          <p className="st-muted">{record.count} {record.count === 1 ? 'attempt' : 'attempts'} · {formatDate(record.latest.at)}</p></div>
        <span>{latest.score}/100 · {record.submitted?.at === record.latest.at ? 'Submitted' : latest.passed ? 'Passed' : 'Needs revision'}</span>
      </li>)}</ul>
      <Link className="st-action" to="/portfolio">My Evidence <ArrowRight size={14} aria-hidden /></Link>
    </section>}
    {!records.length ? pilot.length || !results ? null : <section className="st-panel st-empty" aria-labelledby="progress-empty">
      <span className="st-distinct"><ChartNoAxesColumnIncreasing size={21} aria-hidden /></span>
      <h2 id="progress-empty">No Level 1 or workspace attempts yet</h2>
      <p className="st-muted">Start a Level 1 challenge to see your history here.</p>
      <ButtonLink to="/level-1" variant="primary">Start Level 1 <ArrowRight size={15} aria-hidden /></ButtonLink>
    </section> : <>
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
