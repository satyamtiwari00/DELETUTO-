import type { Status } from '../types'
import { cn } from '../lib/utils'

export const STAGES = ['Skill', 'Challenge', 'Build', 'Evaluate', 'Proof'] as const

/** Which stage of the DELETUTO path a challenge is in. */
export function stageIndex(status: Status | 'not_started'): number {
  switch (status) {
    case 'not_started': return 1
    case 'in_progress':
    case 'revision': return 2
    case 'submitted': return 3
    case 'completed': return 4
  }
}

/** The signature element: Skill, Challenge, Build, Evaluate, Proof as one path. */
export function LoopStages({ status, compact = false }: { status: Status | 'not_started'; compact?: boolean }) {
  const current = stageIndex(status)
  return (
    <ol className="flex flex-wrap items-center gap-y-2" aria-label={`Stage ${current + 1} of 5: ${STAGES[current]}`}>
      {STAGES.map((s, i) => {
        const done = i < current || status === 'completed'
        const on = i === current && status !== 'completed'
        return (
          <li key={s} className="flex items-center" aria-current={on ? 'step' : undefined}>
            <span className="flex items-center gap-1.5">
              <span
                className={cn(
                  'block size-2.5 rounded-full border',
                  done && 'border-accent bg-accent',
                  on && 'border-accent bg-ink-card ring-2 ring-accent/35',
                  !done && !on && 'border-ink-lineStrong bg-transparent',
                )}
              />
              {(!compact || on) && (
                <span className={cn('text-xs', on ? 'text-text' : done ? 'text-text-2' : 'text-text-3')}>{s}</span>
              )}
            </span>
            {i < STAGES.length - 1 && <span className={cn('mx-1.5 h-px w-2 sm:mx-2 sm:w-6', i < current ? 'bg-accent' : 'bg-ink-lineStrong')} aria-hidden />}
          </li>
        )
      })}
    </ol>
  )
}
