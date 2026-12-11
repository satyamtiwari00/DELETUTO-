import { useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import { challengeMatchesSkill, challenges, domains, getDomain, getSubskill } from '../data'
import { useApp } from '../store/AppStore'
import { LEVELS, type Level } from '../types'
import { Button, Card, EmptyState, PageHeader, Segmented, TextInput } from '../components/ui'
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
      (!needle || [
        c.title, c.objective, c.context, getDomain(c.domainId)?.name,
        getSubskill(c.domainId, c.subskillId)?.name,
        ...(c.relatedSkills ?? []).map((s) => getSubskill(s.domainId, s.subskillId)?.name),
      ].join(' ').toLowerCase().includes(needle)),
  )
  const filtered = Boolean(q || domain || level || status)

  return (
    <>
      <PageHeader title="Challenges" subtitle="Every challenge shows its rubric before you start, so you know how the work is judged." />

      <Card as="section" className="mb-6 p-4 sm:p-5">
        <h2 className="mb-3 text-sm font-semibold">Find a challenge</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
          <div className="relative min-w-0">
            <label htmlFor="q" className="mb-1.5 block text-[13px] text-text-3">Search</label>
            <Search size={16} className="pointer-events-none absolute bottom-3 left-3 text-text-3" aria-hidden />
            <TextInput id="q" value={q} onChange={(e) => set('q', e.target.value)} className="pl-9" placeholder="Search titles or skills" />
          </div>
          <div>
            <label htmlFor="dom" className="mb-1.5 block text-[13px] text-text-3">Domain</label>
            <select id="dom" value={domain} onChange={(e) => set('domain', e.target.value)} className="field h-10">
              <option value="">All domains</option>
              {domains.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="st" className="mb-1.5 block text-[13px] text-text-3">Status</label>
            <select id="st" value={status} onChange={(e) => set('status', e.target.value)} className="field h-10">
              {STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <Segmented<Level | ''> label="Difficulty" value={level} onChange={(v) => set('level', v)}
            options={[{ value: '', label: 'All levels' }, ...LEVELS.map((l) => ({ value: l, label: l }))]} />
          {filtered && shown.length > 0 && <Button size="sm" variant="ghost" onClick={() => setParams({}, { replace: true })}>Clear filters</Button>}
        </div>
      </Card>

      <p className="tabular mb-4 font-mono text-[13px] text-text-3" aria-live="polite">{shown.length} of {challenges.length} challenges</p>

      {shown.length === 0 ? (
        <EmptyState
          title="No challenges match these filters"
          body={filtered ? 'Loosen a filter to see more.' : 'No challenges are published yet.'}
          action={filtered ? <Button onClick={() => setParams({}, { replace: true })}>Clear filters</Button> : undefined}
        />
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">{shown.map((c) => <li key={c.id}><ChallengeCard challenge={c} /></li>)}</ul>
      )}
    </>
  )
}
