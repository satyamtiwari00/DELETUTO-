import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Clock, Search } from 'lucide-react'
import { challengeMatchesSkill, challenges, domains, getDomain, getSubskill } from '../data'
import { isAvailableChallenge, isAvailableDomain } from '../lib/freePaths'
import { useApp } from '../store/AppStore'
import { LEVELS, type Level } from '../types'
import { Badge, Button, EmptyState, TextInput } from '../components/ui'
import { StatusBadge } from '../components/StatusBadge'
import './StitchOverview.css'

const STATUSES = [
  ['', 'Any status'], ['not_started', 'Not started'], ['in_progress', 'In progress'],
  ['submitted', 'Submitted'], ['revision', 'Revision needed'], ['completed', 'Completed'],
] as const

export default function Library() {
  const { statusOf } = useApp()
  const discoverable = challenges.filter(c => isAvailableChallenge(c.id) || statusOf(c.id) !== 'not_started')
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const domain = params.get('domain') ?? ''
  const level = (LEVELS as string[]).includes(params.get('level') ?? '') ? (params.get('level') as Level) : ''
  const status = params.get('status') ?? ''

  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params)
    v ? next.set(k, v) : next.delete(k)
    setParams(next, { replace: true })
  }

  const needle = q.trim().toLowerCase()
  const shown = discoverable.filter(
    (c) =>
      challengeMatchesSkill(c, domain) &&
      (!level || c.level === level) &&
      (!status || statusOf(c.id) === status) &&
      (!needle || [
        c.title, c.objective, c.context, getDomain(c.domainId)?.name,
        getSubskill(c.domainId, c.subskillId)?.name,
        ...(c.relatedSkills ?? []).map((s) => getSubskill(s.domainId, s.subskillId)?.name),
      ].join(' ').toLowerCase().includes(needle)),
  )
  const filtered = Boolean(q || domain || level || status)

  return (
    <div className="stitch-overview stitch-catalog">
      <header className="st-intro"><p className="st-eyebrow">Practice Library</p><h1>Challenge Catalog</h1>
        <p className="st-muted">Choose a practical task. Read the brief and acceptance criteria before you start.</p></header>
      <section className="st-panel st-stack st-catalog-filters" aria-label="Find a challenge">
        <div className="st-chipbar" aria-label="Domains">
          <button type="button" className="st-chip" aria-pressed={!domain} onClick={() => set('domain', '')}>All available ({discoverable.length})</button>
          {domains.map(d => <button type="button" className="st-chip" key={d.id} disabled={!isAvailableDomain(d.id) && !discoverable.some(c=>c.domainId===d.id)} aria-pressed={domain === d.id} onClick={() => set('domain', d.id)}>{d.name}{!isAvailableDomain(d.id) ? ' · Coming Soon' : ''}</button>)}
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="relative min-w-0">
            <label htmlFor="q" className="mb-1 block text-xs text-text-3">Search</label>
            <Search size={16} className="pointer-events-none absolute bottom-3 left-3 text-text-3" aria-hidden />
            <TextInput id="q" value={q} onChange={(e) => set('q', e.target.value)} className="pl-9" placeholder="Search titles or skills" />
          </div>
          <div>
            <label htmlFor="st-level" className="mb-1 block text-xs text-text-3">Difficulty</label>
            <select id="st-level" value={level} onChange={e => set('level', e.target.value)} className="field h-10">
              <option value="">All levels</option>{LEVELS.map(l => <option key={l}>{l}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="st" className="mb-1 block text-xs text-text-3">Status</label>
            <select id="st" value={status} onChange={(e) => set('status', e.target.value)} className="field h-10">
              {STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
        </div>
      </section>
      <div className="st-row-head">
        <p className="st-kbd" aria-live="polite">{shown.length} of {discoverable.length} challenges</p>
        {filtered && <Button size="sm" variant="ghost" onClick={() => setParams({}, { replace: true })}>Clear filters</Button>}
      </div>
      {shown.length === 0 ? (
        <EmptyState title="No challenges match these filters" body="Loosen a filter to see more." />
      ) : (
        <ul className="st-catalog-list">{shown.map(c => <li key={c.id} className="st-panel st-catalog-row">
          <div className="st-row-head"><p className="st-eyebrow st-accent">{getDomain(c.domainId)?.name}</p><span className="st-kbd inline-flex items-center gap-1"><Clock size={13} aria-hidden />{c.estimatedMinutes} min</span></div>
          <h2>{c.title}</h2><p className="st-muted">{c.objective}</p>
          <div className="st-chipbar"><Badge>{c.level}</Badge><StatusBadge status={statusOf(c.id)} /></div>
          <div className="st-panel-footer"><Link className="st-action" to={`/challenges/${c.id}`}>View brief <ArrowRight size={14} aria-hidden /><span className="sr-only">: {c.title}</span></Link></div>
        </li>)}</ul>
      )}
    </div>
  )
}
