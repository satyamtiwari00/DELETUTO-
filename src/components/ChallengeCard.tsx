import { Link } from 'react-router-dom'
import { Clock } from 'lucide-react'
import type { Challenge, Level } from '../types'
import { getDomain, getSubskill } from '../data'
import { useApp } from '../store/AppStore'
import { formatMinutes } from '../lib/utils'
import { DomainIcon } from './domainIcons'
import { LoopStages } from './LoopStages'
import { StatusBadge } from './StatusBadge'
import { Badge } from './ui'

export const levelTone = (l: Level) => (l === 'Beginner' ? 'teal' : l === 'Intermediate' ? 'blue' : 'amber')

export function ChallengeCard({ challenge: c }: { challenge: Challenge }) {
  const { statusOf } = useApp()
  const status = statusOf(c.id)
  const domain = getDomain(c.domainId)
  return (
    <Link
      to={`/challenges/${c.id}`}
      className="group flex h-full flex-col rounded-card border border-ink-line bg-ink-card p-5 transition-colors duration-150 hover:border-ink-lineStrong hover:bg-[#151b30]"
    >
      <div className="flex items-center justify-between gap-2 text-text-3">
        <span className="flex min-w-0 items-center gap-2 text-[13px]">
          <DomainIcon name={domain?.icon ?? ''} size={16} />
          <span className="truncate">{getSubskill(c.domainId, c.subskillId)?.name}</span>
        </span>
        <StatusBadge status={status} />
      </div>
      <h3 lang={c.language} className="mt-3 text-base leading-6 text-text">{c.title}</h3>
      <p lang={c.language} className="mt-2 line-clamp-2 text-sm text-text-2">{c.objective}</p>
      <div className="mt-auto pt-5">
        <div className="mb-4"><LoopStages status={status} compact /></div>
        <div className="flex flex-wrap items-center gap-3 text-[13px] text-text-3">
          <Badge tone={levelTone(c.level)}>{c.level}</Badge>
          {!!c.relatedSkills?.length && <Badge tone="teal"><span lang="hi">कई कौशल</span></Badge>}
          <span className="flex items-center gap-1"><Clock size={14} strokeWidth={1.5} aria-hidden /> {formatMinutes(c.estimatedMinutes)}</span>
        </div>
      </div>
    </Link>
  )
}
