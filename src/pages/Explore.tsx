import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search } from 'lucide-react'
import { challenges, domains } from '../data'
import { useApp } from '../store/AppStore'
import { Button, Card, EmptyState, PageHeader, ProgressBar, TextInput } from '../components/ui'
import { DomainIcon } from '../components/domainIcons'

export default function Explore() {
  const { state } = useApp()
  const [q, setQ] = useState('')

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase()
    if (!needle) return domains
    return domains.filter((d) => [d.name, d.summary, ...d.subskills.map((s) => s.name)].join(' ').toLowerCase().includes(needle))
  }, [q])

  return (
    <>
      <PageHeader title="Explore skills" subtitle="Ten domains, each broken into subskills with practical challenges. Pick a domain to choose a subskill and difficulty." />
      <div className="relative mb-6 max-w-md">
        <label htmlFor="skill-search" className="sr-only">Search skills</label>
        <Search size={16} className="pointer-events-none absolute left-3 top-3 text-text-3" aria-hidden />
        <TextInput id="skill-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="pl-9" />
      </div>

      {shown.length === 0 ? (
        <EmptyState title={`No skills match "${q}"`} body="Try a broader word, such as data, design or security." action={<Button onClick={() => setQ('')}>Clear search</Button>} />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((d) => {
            const total = challenges.filter((c) => c.domainId === d.id)
            const done = total.filter((c) => state.progress[c.id]?.status === 'completed').length
            return (
              <li key={d.id}>
                <Link to={`/explore/${d.id}`} className="block h-full">
                  <Card className="flex h-full flex-col p-5 transition-colors duration-150 hover:border-ink-lineStrong hover:bg-[#151b30]">
                    <span className="mb-4 flex size-9 items-center justify-center rounded-control bg-ink-raised text-accent-strong"><DomainIcon name={d.icon} /></span>
                    <h2 className="text-base">{d.name}</h2>
                    <p className="mt-1.5 text-sm text-text-2">{d.summary}</p>
                    <p className="mt-4 text-[13px] text-text-3">{d.subskills.map((s) => s.name).join(' · ')}</p>
                    <div className="mt-auto pt-5">
                      <div className="mb-2 flex justify-between text-[13px] text-text-3">
                        <span className="tabular font-mono">{total.length} challenge{total.length === 1 ? '' : 's'}</span>
                        <span className="tabular font-mono">{done} completed</span>
                      </div>
                      <ProgressBar label={`${d.name} progress`} value={total.length ? (done / total.length) * 100 : 0} tone="teal" />
                    </div>
                  </Card>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
