import type { Status } from '../types'

export const guidedTracks = [
  { id: 'study-checklist-web', name: 'Coding', outcome: 'Build a study checklist and test adding, completing, and reloading tasks.' },
  { id: 'support-triage-prompt', name: 'Applied AI', outcome: 'Build a support triage prompt and check it against sample messages.' },
  { id: 'event-poster-hierarchy', name: 'Digital creativity', outcome: 'Design an event poster and test whether someone can read the essential details at a glance.' },
] as const

export function guidedDestination(id: string, status: Status | 'not_started') {
  switch (status) {
    case 'completed': return { to: `/portfolio/${id}`, label: 'Open portfolio proof' }
    case 'submitted': return { to: `/evaluation/${id}`, label: 'Review feedback' }
    case 'revision': return { to: `/workspace/${id}`, label: 'Continue revision' }
    case 'in_progress': return { to: `/workspace/${id}`, label: 'Resume project' }
    default: return { to: `/challenges/${id}`, label: 'Read project brief' }
  }
}
