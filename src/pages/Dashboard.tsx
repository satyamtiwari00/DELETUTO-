import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { challenges, domains, getChallenge, getDomain } from '../data'
import { formatDate, formatMinutes, todayLabel } from '../lib/utils'
import { ButtonLink, Card, EmptyState, PageHeader, ProgressBar } from '../components/ui'
import { LoopStages } from '../components/LoopStages'
import { ChallengeCard } from '../components/ChallengeCard'
import { guidedTracks } from '../lib/guided'
import { StatusBadge } from '../components/StatusBadge'
import { DomainIcon } from '../components/domainIcons'

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <Card className="p-5">
      <p className="text-[13px] text-text-3">{label}</p>
      <p className="tabular mt-3 text-[30px] font-medium leading-none">{value}</p>
    </Card>
  )
}

const eventText = { started: 'Started', submitted: 'Submitted', revision: 'Revision requested for', completed: 'Completed' } as const

export default function Dashboard() {
  const { state } = useApp()
  const list = Object.values(state.progress)
  const name = state.settings.displayName.trim()

  if (list.length === 0) {
    const starters = guidedTracks.flatMap(({ id }) => { const challenge = getChallenge(id); return challenge ? [challenge] : [] })
    return (
      <>
        <PageHeader title={name ? `${name}'s overview` : 'Overview'} subtitle={todayLabel()} />
        <EmptyState
          title="Pick a skill, build something, keep the proof"
          body="DOLOOP is organised around practical challenges. Each one has a brief, a rubric you can read before you start, and a project you can show afterwards."
          action={<><ButtonLink to="/level-1" variant="primary">Start Level 1 <ArrowRight size={16} aria-hidden /></ButtonLink><ButtonLink to="/challenges">Browse challenges</ButtonLink></>}
          icon={<LoopStages status="not_started" />}
        />
        <h2 className="mb-4 mt-10 text-lg">Good first challenges</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{starters.map((c) => <ChallengeCard key={c.id} challenge={c} />)}</div>
      </>
    )
  }

  const byUpdated = [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const active = byUpdated.filter((p) => p.status !== 'completed')
  const current = active[0]
  const currentChallenge = current && getChallenge(current.challengeId)
  const completed = list.filter((p) => p.status === 'completed')
  const minutes = completed.reduce((s, p) => s + (getChallenge(p.challengeId)?.estimatedMinutes ?? 0), 0)

  const touchedDomains = new Set(list.map((p) => getChallenge(p.challengeId)?.domainId))
  const recommended = challenges
    .filter((c) => !state.progress[c.id])
    .sort((a, b) => Number(touchedDomains.has(b.domainId)) - Number(touchedDomains.has(a.domainId)) || ['Beginner', 'Intermediate', 'Advanced'].indexOf(a.level) - ['Beginner', 'Intermediate', 'Advanced'].indexOf(b.level))
    .slice(0, 3)

  const domainRows = domains
    .map((d) => {
      const total = challenges.filter((c) => c.domainId === d.id).length
      const done = completed.filter((p) => getChallenge(p.challengeId)?.domainId === d.id).length
      const started = list.filter((p) => getChallenge(p.challengeId)?.domainId === d.id).length
      return { d, total, done, started }
    })
    .filter((r) => r.started > 0)
    .sort((a, b) => b.done - a.done || b.started - a.started)

  const events = list
    .flatMap((p) => p.events.map((e) => ({ ...e, challengeId: p.challengeId })))
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 6)

  return (
    <>
      <PageHeader title={name ? `${name}'s overview` : 'Overview'} subtitle={todayLabel()} />
      <ButtonLink to="/level-1" size="sm" className="mb-6">Level 1 · Guided <ArrowRight size={14} aria-hidden /></ButtonLink>

      {current && currentChallenge && (
        <Card className="mb-6 p-6" as="section">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="mb-2 flex items-center gap-2 text-[13px] text-text-3">
                <DomainIcon name={getDomain(currentChallenge.domainId)?.icon ?? ''} size={16} /> Continue where you left off
              </p>
              <h2 className="text-[22px] leading-7">{currentChallenge.title}</h2>
            </div>
            <StatusBadge status={current.status} />
          </div>
          <div className="mt-5"><LoopStages status={current.status} /></div>
          <div className="mt-5 max-w-md">
            <div className="mb-2 flex justify-between text-[13px] text-text-3">
              <span>Steps ticked off</span>
              <span className="tabular font-mono">{current.stepsDone.length}/{currentChallenge.steps.length}</span>
            </div>
            <ProgressBar label="Steps completed" value={(current.stepsDone.length / currentChallenge.steps.length) * 100} />
          </div>
          <div className="mt-6">
            {current.status === 'submitted'
              ? <ButtonLink to={`/evaluation/${current.challengeId}`} variant="primary">Review feedback <ArrowRight size={16} aria-hidden /></ButtonLink>
              : <ButtonLink to={`/workspace/${current.challengeId}`} variant="primary">{current.status === 'revision' ? 'Revise project' : 'Open workspace'} <ArrowRight size={16} aria-hidden /></ButtonLink>}
          </div>
        </Card>
      )}

      <section aria-label="Totals" className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Completed" value={completed.length} />
        <Stat label="In progress" value={list.filter((p) => p.status === 'in_progress' || p.status === 'revision').length} />
        <Stat label="Awaiting review" value={list.filter((p) => p.status === 'submitted').length} />
        <Stat label="Challenge time completed" value={formatMinutes(minutes)} />
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="rec">
          <h2 id="rec" className="mb-4 text-lg">Recommended next</h2>
          {recommended.length ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">{recommended.slice(0, 2).map((c) => <ChallengeCard key={c.id} challenge={c} />)}</div>
          ) : (
            <EmptyState title="You have started every available challenge" body="More challenges are on the roadmap. Revisit a completed project to improve it." />
          )}
          {recommended.length > 2 && (
            <Link to="/challenges" className="mt-4 inline-flex items-center gap-1 text-sm text-accent-strong hover:underline">All challenges <ArrowRight size={14} aria-hidden /></Link>
          )}
        </section>

        <div className="space-y-6">
          <Card className="p-5" as="section">
            <h2 className="mb-4 text-base">Practice by domain</h2>
            <ul className="space-y-4">
              {domainRows.map(({ d, total, done, started }) => (
                <li key={d.id}>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                    <Link to={`/explore/${d.id}`} className="truncate text-text-2 hover:text-text">{d.name}</Link>
                    <span className="tabular shrink-0 font-mono text-xs text-text-3">{done}/{total} done · {started} started</span>
                  </div>
                  <ProgressBar label={`${d.name} completed`} value={(done / total) * 100} tone="teal" />
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-5" as="section">
            <h2 className="mb-4 text-base">Recent activity</h2>
            <ul className="space-y-3">
              {events.map((e, i) => {
                const c = getChallenge(e.challengeId)
                return (
                  <li key={i} className="flex items-start justify-between gap-3 text-sm">
                    <span className="text-text-2">{eventText[e.type]} <Link to={`/challenges/${e.challengeId}`} className="text-text hover:underline">{c?.title}</Link>{e.version && e.version > 1 ? ` (v${e.version})` : ''}</span>
                    <span className="shrink-0 font-mono text-xs text-text-3">{formatDate(e.at)}</span>
                  </li>
                )
              })}
            </ul>
          </Card>
        </div>
      </div>
    </>
  )
}
