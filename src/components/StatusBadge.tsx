import type { Status } from '../types'
import { Badge } from './ui'

const map = {
  not_started: ['Not started', 'neutral'],
  in_progress: ['In progress', 'blue'],
  submitted: ['Submitted', 'amber'],
  revision: ['Revision needed', 'amber'],
  completed: ['Completed', 'green'],
} as const

export function StatusBadge({ status }: { status: Status | 'not_started' }) {
  const [label, tone] = map[status]
  return <Badge tone={tone}>{label}</Badge>
}
