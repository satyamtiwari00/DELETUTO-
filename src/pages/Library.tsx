import { useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import { challengeMatchesSkill, challenges, domains } from '../data'
import { useApp } from '../store/AppStore'
import { LEVELS, type Level } from '../types'
import { Button, EmptyState, PageHeader, Segmented, TextInput } from '../components/ui'
import { ChallengeCard } from '../components/ChallengeCard'

const STATUSES = [
  ['', 'Any status'], ['not_started', 'Not started'], ['in_progress', 'In progress'],
  ['submitted', 'Submitted'], ['revision', 'Revision needed'], ['completed', 'Completed'],
] as const

export default function Library() {
  const { statusOf } = useApp()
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
  const shown = challenges.filter(
    (c) =>
      challengeMatchesSkill(c, domain) &&
      (!level || c.level === level) &&
      (!status || statusOf(c.id) === status) &&
      (!needle || `${c.title} ${c.objective} ${c.context}`.toLowerCase().includes(needle)),
  )
  const filtered = Boolean(q || domain || level || status)

  return (
    <>
      <PageHeader title="Challenges" subtitle="Every challenge shows its rubric before you start, so you know how the work is judged." />

      <div className="mb-6 flex flex-wrap items-end gap-4">
        <div className="relative w-full sm:w-64">
          <label htmlFor="q" className="mb-1.5 block text-[13px] text-text-3">Search</label>
          <Search size={16} className="pointer-events-none absolute bottom-3 left-3 text-text-3" aria-hidden />
          <TextInput id="q" value={q} onChange={(e) => set('q', e.target.value)} className="pl-9" />
        </div>
        <div>
          <label htmlFor="dom" className="mb-1.5 block text-[13px] text-text-3">Domain</label>
          <select id="dom" value={domain} onChange={(e) => set('domain', e.target.value)} className="field h-10 w-56">
            <option value="">All domains</option>
            {domains.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="st" className="mb-1.5 block text-[13px] text-text-3">Status</label>
          <select id="st" value={status} onChange={(e) => set('status', e.target.value)} className="field h-10 w-44">
            {STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <Segmented<Level | ''> label="Difficulty" value={level} onChange={(v) => set('level', v)}
          options={[{ value: '', label: 'All levels' }, ...LEVELS.map((l) => ({ value: l, label: l }))]} />
      </div>

      <p className="tabular mb-4 font-mono text-[13px] text-text-3" aria-live="polite">{shown.length} of {challenges.length} challenges</p>

      {shown.length === 0 ? (
        <EmptyState
          title="No challenges match these filters"
          body={filtered ? 'Loosen a filter to see more.' : 'No challenges are published yet.'}
          action={filtered ? <Button onClick={() => setParams({}, { replace: true })}>Clear filters</Button> : undefined}
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{shown.map((c) => <li key={c.id}><ChallengeCard challenge={c} /></li>)}</ul>
      )}
    </>
  )
}
