import { Link } from 'react-router-dom'
import type { Challenge, Progress } from '../types'
import { getDomain } from '../data'
import { latestResult } from '../lib/progress'
import { formatDate } from '../lib/utils'
import { Badge, ProgressBar } from './ui'

/** The portfolio moment: a project shown as a proof record, with its rubric result attached. */
export function ProofCard({ challenge: c, progress: p }: { challenge: Challenge; progress: Progress }) {
  const last = latestResult(p)
  const domain = getDomain(c.domainId)
  return (
    <Link to={`/portfolio/${c.id}`} className="print-card block h-full rounded-card border border-ink-lineStrong bg-ink-card p-5 transition-colors duration-150 hover:bg-ink-hover">
      <div className="flex items-center justify-between gap-3 font-mono text-xs text-text-3">
        <span className="truncate">{domain?.name}</span>
        <span>{p.completedAt ? formatDate(p.completedAt) : ''}</span>
      </div>
      <h3 className="mt-3 text-base leading-6">{c.title}</h3>
      <p className="mt-1.5 line-clamp-2 text-sm text-text-2">{c.objective}</p>
      {last && (
        <ul className="mt-4 space-y-2.5 border-t border-dashed border-ink-lineStrong pt-4">
          {c.criteria.map((r) => {
            const score = last.result.criteria.find((x) => x.id === r.id)?.score ?? 0
            return (
              <li key={r.id}>
                <div className="mb-1 flex justify-between gap-2 text-xs text-text-3"><span className="truncate">{r.label}</span><span className="tabular font-mono">{score}/4</span></div>
                <ProgressBar label={`${r.label} score`} value={(score / 4) * 100} tone="green" />
              </li>
            )
          })}
        </ul>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-ink-lineStrong pt-4">
        <span className="tabular font-mono text-lg">{last?.result.percent ?? 0}%</span>
        <span className="flex gap-2">
          <Badge>{last?.result.kind === 'ai' ? 'AI reviewed' : 'Rule checked'}</Badge>
          <Badge tone={p.visibility === 'portfolio' ? 'teal' : 'neutral'}>{p.visibility === 'portfolio' ? 'In portfolio' : 'Private'}</Badge>
        </span>
      </div>
    </Link>
  )
}
