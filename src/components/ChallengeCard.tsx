import { useCopy } from './Bulletin'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Clock } from 'lucide-react'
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
  const copy = useCopy()
  const { statusOf } = useApp()
  const status = statusOf(c.id)
  const domain = getDomain(c.domainId)
  return (
    <Link
      to={`/challenges/${c.id}`}
      className="group flex h-full flex-col rounded-card border border-ink-line bg-ink-card p-5 transition-colors duration-150 hover:border-ink-lineStrong hover:bg-ink-hover"
    >
      <div className="flex items-center justify-between gap-2 text-text-3">
        <span className="flex min-w-0 items-center gap-2 text-[13px]">
          <DomainIcon name={domain?.icon ?? ''} size={16} />
          <span className="truncate">{getSubskill(c.domainId, c.subskillId)?.name}</span>
        </span>
        <StatusBadge status={status} />
      </div>
      <div className="mt-3 flex items-start justify-between gap-2">
        <h3 className="text-base font-semibold leading-6 text-text">{c.title}</h3>
        <ArrowUpRight size={16} className="mt-1 shrink-0 text-text-3 group-hover:text-accent-strong" aria-hidden />
      </div>
      <p className="mt-2 line-clamp-2 text-sm text-text-2">{copy['challenge-'+c.id] || c.objective}</p>
      <div className="mt-auto pt-5">
        <div className="mb-4"><LoopStages status={status} compact /></div>
        <div className="flex flex-wrap items-center gap-3 text-[13px] text-text-3">
          <Badge tone={levelTone(c.level)}>{c.level}</Badge>
          {!!c.relatedSkills?.length && <Badge tone="teal"><span>Multiple skills</span></Badge>}
          <span className="flex items-center gap-1"><Clock size={14} strokeWidth={1.5} aria-hidden /> {formatMinutes(c.estimatedMinutes)}</span>
        </div>
      </div>
    </Link>
  )
}
