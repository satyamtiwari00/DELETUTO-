import { useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { challengesFor, getDomain } from '../data'
import { LEVELS, type Level } from '../types'
import { Button, ButtonLink, EmptyState, ErrorState, PageHeader, Segmented } from '../components/ui'
import { ChallengeCard } from '../components/ChallengeCard'
import { useApp } from '../store/AppStore'
import { isAvailableChallenge, isAvailableDomain } from '../lib/freePaths'
import { cn } from '../lib/utils'

export default function SkillDetails() {
  const { domainId } = useParams()
  const [params, setParams] = useSearchParams()
  const domain = getDomain(domainId)
  const { statusOf } = useApp()
  const available = (c: {id:string}) => isAvailableChallenge(c.id) || statusOf(c.id) !== 'not_started'

  if (!domain) {
    return <ErrorState title="Skill domain not found" body="That domain does not exist." action={<ButtonLink to="/explore" variant="primary">Back to skills</ButtonLink>} />
  }

  const sub = domain.subskills.some((s) => s.id === params.get('sub')) ? params.get('sub')! : ''
  const level = (LEVELS as string[]).includes(params.get('level') ?? '') ? (params.get('level') as Level) : ''
  const set = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) v ? next.set(k, v) : next.delete(k)
    setParams(next, { replace: true })
  }

  const bySub = challengesFor({ domainId: domain.id, subskillId: sub || undefined }).filter(available)
  const results = challengesFor({ domainId: domain.id, subskillId: sub || undefined, level: level || undefined }).filter(available)
  const subName = domain.subskills.find((s) => s.id === sub)?.name

  return (
    <>
      <ButtonLink to="/explore" variant="ghost" size="sm" className="-ml-3 mb-4"><ArrowLeft size={14} aria-hidden /> All skills</ButtonLink>
      <PageHeader title={domain.name} subtitle={isAvailableDomain(domain.id) ? domain.summary : 'Coming Soon. Your earlier saved work remains accessible.'} />

      <section aria-labelledby="sub-h" className="mb-8">
        <h2 id="sub-h" className="mb-3 text-base"><span className="mr-2 font-mono text-text-3">1</span>Choose a subskill</h2>
        <div role="radiogroup" aria-label="Subskill" className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {[{ id: '', name: 'All subskills', summary: `Every ${domain.name} challenge` }, ...domain.subskills].map((s) => {
            const on = s.id === sub
            const n = challengesFor({ domainId: domain.id, subskillId: s.id || undefined }).filter(available).length
            return (
              <button
                key={s.id || 'all'} type="button" role="radio" aria-checked={on} onClick={() => set({ sub: s.id })}
                className={cn(
                  'rounded-card border p-4 text-left transition-colors duration-150',
                  on ? 'border-accent bg-ink-raised' : 'border-ink-line bg-ink-card hover:border-ink-lineStrong',
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-sm text-text">{s.name}</span>
                  <span className="tabular font-mono text-xs text-text-3">{n}</span>
                </span>
                <span className="mt-1 block text-[13px] leading-5 text-text-3">{s.summary}</span>
              </button>
            )
          })}
        </div>
      </section>

      <section aria-labelledby="lvl-h" className="mb-8">
        <h2 id="lvl-h" className="mb-3 text-base"><span className="mr-2 font-mono text-text-3">2</span>Choose a difficulty</h2>
        <Segmented<Level | ''>
          label="Difficulty" value={level} onChange={(v) => set({ level: v })}
          options={[{ value: '', label: 'All levels', count: bySub.length }, ...LEVELS.map((l) => ({ value: l, label: l, count: bySub.filter((c) => c.level === l).length }))]}
        />
      </section>

      <section aria-labelledby="res-h">
        <h2 id="res-h" className="mb-4 text-base"><span className="mr-2 font-mono text-text-3">3</span>Challenges{subName ? ` in ${subName}` : ''}{level ? `, ${level}` : ''}</h2>
        {results.length === 0 ? (
          <EmptyState
            title="No challenges here yet"
            body={bySub.length ? `There are ${bySub.length} challenge${bySub.length === 1 ? '' : 's'} in this subskill at other levels.` : 'This subskill has no published challenges yet. It is on the roadmap.'}
            action={<>{level && <Button onClick={() => set({ level: '' })}>Show all levels</Button>}{sub && <Button onClick={() => set({ sub: '', level: '' })}>Show all subskills</Button>}</>}
          />
        ) : (
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">{results.map((c) => <li key={c.id}><ChallengeCard challenge={c} /></li>)}</ul>
        )}
      </section>
    </>
  )
}
