import { ArrowRight, Check, Clock } from 'lucide-react'
import { getChallenge } from '../data'
import { guidedDestination, guidedTracks } from '../lib/guided'
import { TRIAGE_CHALLENGE_ID } from '../lib/triageLab'
import { useApp } from '../store/AppStore'
import { StatusBadge } from '../components/StatusBadge'
import { Badge, ButtonLink, ProgressBar } from '../components/ui'
import './StitchOverview.css'

export default function Guided() {
  const { statusOf } = useApp()
  const done = guidedTracks.filter(({ id }) => statusOf(id) === 'completed').length
  return <div className="stitch-overview">
    <header className="st-intro"><p className="st-eyebrow">Structured Progression</p><h1>Level 1 — Guided Practice</h1>
      <p className="st-muted">{done} of {guidedTracks.length} guided projects completed</p>
      <ProgressBar value={100 * done / guidedTracks.length} label="Guided projects completed" />
    </header>
    <section className="st-panel" aria-label="How guided practice works">
      <div className="st-row-head"><h2>Build something. Keep the proof.</h2><Badge tone={done ? 'green' : 'blue'}>{done ? 'First project complete' : 'Goal: finish one project'}</Badge></div>
      <p className="st-muted st-reading">Follow a brief, build in steps, use hints if needed, check your work against the rubric and revise before you save the proof.</p>
      <p className="st-muted flex items-start gap-2"><Check size={15} className="mt-0.5 shrink-0" aria-hidden /> Progress and proof are saved in this browser. Feedback is practice, not certification.</p>
    </section>
    <section className="st-stack">
      <div className="st-row-head"><h2>Choose your first project</h2><ButtonLink to="/data-path" size="sm">Explore the data practice path <ArrowRight size={14} aria-hidden /></ButtonLink></div>
      <ol className="st-stack">
        {guidedTracks.map(({ id, name, outcome }, index) => {
          const challenge = getChallenge(id)
          if (!challenge) return null
          const status = statusOf(id)
          const next = guidedDestination(id, status)
          return <li key={id} className="st-panel">
            <div className="st-workline">
              <span className="st-distinct st-kbd">{status === 'completed' ? <Check size={17} aria-label="Completed" /> : String(index + 1).padStart(2, '0')}</span>
              <div className="st-stack">
                <h3>{challenge.title}</h3>
                <p className="st-muted">{outcome}</p>
                {id === TRIAGE_CHALLENGE_ID && <p className="st-muted">Test six realistic messages, fix mistakes, and compare against your first attempt.</p>}
                <div className="st-chipbar"><Badge>{name}</Badge><span className="st-kbd inline-flex items-center gap-1"><Clock size={13} aria-hidden /> About {challenge.estimatedMinutes} min</span><StatusBadge status={status} /></div>
              </div>
              <ButtonLink to={next.to} variant={status === 'not_started' ? 'secondary' : 'primary'}>{next.label} <ArrowRight size={14} aria-hidden /></ButtonLink>
            </div>
          </li>
        })}
      </ol>
    </section>
  </div>
}
