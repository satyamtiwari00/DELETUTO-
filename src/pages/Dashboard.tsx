import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, FolderOpen, Route, Terminal, Sparkles, BadgeCheck } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { challenges, getChallenge, getDomain } from '../data'
import { formatDate, formatMinutes } from '../lib/utils'
import { isAvailableChallenge } from '../lib/freePaths'
import { guidedDestination, guidedTracks } from '../lib/guided'
import { ButtonLink, ProgressBar } from '../components/ui'
import { FirstProjectIntro } from '../components/FirstProjectIntro'
import { StatusBadge } from '../components/StatusBadge'
import './StitchOverview.css'

export default function Dashboard() {
  const { state, statusOf } = useApp()
  const list = Object.values(state.progress)
    .filter(p => getChallenge(p.challengeId))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const current = list.find(p => p.status !== 'completed')
  const currentChallenge = current && getChallenge(current.challengeId)
  const next = current && guidedDestination(current.challengeId, current.status)
  const suggested = challenges.find(c => isAvailableChallenge(c.id) && c.level === 'Beginner' && !state.progress[c.id])
  const guidedDone = guidedTracks.filter(({ id }) => statusOf(id) === 'completed').length
  const name = state.settings.displayName.trim()
  return (
    <div className="stitch-overview stitch-dashboard">
      <header className="st-intro">
        <p className="st-eyebrow">Overview</p>
        <h1>{name ? `${name}, ready to build something today?` : 'Ready to build something today?'}</h1>
      </header>
      <div className="st-columns dashboard-resume">
        <section className="st-panel" aria-label="Current challenge">
          <div className="st-row-head"><p className="st-eyebrow st-accent">{current ? 'Active challenge' : 'Start practising'}</p>{current && <StatusBadge status={current.status} />}</div>
          <h2>{currentChallenge?.title ?? 'Build your first project'}</h2>
          <p className="st-muted">{currentChallenge?.objective ?? 'Choose a real task, make an attempt, and improve it with practical feedback.'}</p>
          <div className="st-panel-footer">
            <span className="st-kbd">{current && currentChallenge ? `${current.submissions.length} submitted · ${current.stepsDone.length}/${currentChallenge.steps.length} steps` : 'No attempts recorded yet'}</span>
            <ButtonLink to={next?.to ?? '/journey'} variant="primary">{current?.status === 'in_progress' ? 'Open workspace' : next?.label ?? 'Start your learning path'} <ArrowRight size={15} aria-hidden /></ButtonLink>
          </div>
        </section>
        <section className="st-panel" aria-label="Learning path progress">
          <p className="st-eyebrow">Current learning path</p>
          <h2>Level 1 — Guided Practice</h2>
          <p className="st-muted">{guidedDone} of {guidedTracks.length} guided challenges completed</p>
          <ProgressBar label="Guided challenges completed" value={(guidedDone / guidedTracks.length) * 100} />
          <div className="st-panel-footer"><Link className="st-action" to="/level-1">View guided practice <ArrowRight size={14} aria-hidden /></Link><Link className="st-action" to="/explore">All learning paths</Link></div>
        </section>
      </div>
      <section className="st-stack" aria-label="Quick actions">
        <h2>Quick actions</h2>
        <div className="st-quick-actions">
          {[
            { to: '/explore', icon: Route, label: 'Explore skills', detail: 'Choose a skill or level' },
            { to: '/challenges', icon: Terminal, label: 'Find a challenge', detail: 'Find a practical task' },
            { to: '/mentor', icon: Sparkles, label: 'Ask AI Mentor', detail: 'Get guidance when stuck' },
            { to: '/portfolio', icon: BadgeCheck, label: 'Review evidence', detail: 'Review your saved proof' },
          ].map(({ to, icon: Icon, label, detail }) => <Link key={to} className="st-quick-action" to={to}><span className="st-distinct"><Icon size={19} aria-hidden /></span><span><strong>{label}</strong><small>{detail}</small></span><ArrowRight size={15} aria-hidden /></Link>)}
        </div>
      </section>
      <div className="st-columns-reverse">
        <section className="st-stack">
          <h2>Recommended next challenge</h2>
          <div className="st-panel">
            {suggested ? <>
              <div className="st-row-head"><p className="st-eyebrow st-accent">{getDomain(suggested.domainId)?.name}</p><span className="st-kbd">{formatMinutes(suggested.estimatedMinutes)} estimated</span></div>
              <h3>{suggested.title}</h3><p className="st-muted">{suggested.objective}</p>
              <div><ButtonLink to={`/challenges/${suggested.id}`}>Read challenge brief <ArrowRight size={14} aria-hidden /></ButtonLink></div>
            </> : <p className="st-muted">You've tried all beginner challenges. Browse the full catalog for more practice.</p>}
          </div>
        </section>
        <section className="st-stack">
          <div className="st-row-head"><h2>Recent attempts &amp; saved evidence</h2><Link className="st-action" to="/progress">View progress</Link></div>
          <ul className="st-list">
            {list.slice(0, 4).map(p => {
              const c = getChallenge(p.challengeId)
              return <li key={p.challengeId} className="st-list-item">
                <div><Link className="font-medium hover:underline" to={guidedDestination(p.challengeId, p.status).to}>{c?.title}</Link><p className="st-muted">{p.submissions.length} submitted · {formatDate(p.updatedAt)}</p></div>
                <StatusBadge status={p.status} />
              </li>
            })}
            {!list.length && <li className="st-list-item"><span className="st-muted">Your challenges and saved proof will appear here.</span><FolderOpen size={18} aria-hidden /></li>}
          </ul>
          <Link className="st-action justify-self-start" to="/portfolio">My evidence <ArrowRight size={14} aria-hidden /></Link>
        </section>
      </div>
      <section className="st-row-head border-t border-ink-line pt-3" aria-label="More ways to practice">
        <ButtonLink to="/explore"><BookOpen size={15} aria-hidden /> Free learning paths</ButtonLink>
        <Link className="st-action" to="/challenges">Browse all challenges</Link>
      </section>
      {!list.length && <details className="st-detail"><summary>Try an interactive example</summary><FirstProjectIntro /></details>}
    </div>
  )
}
