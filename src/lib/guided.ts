import type { Status } from '../types'

export const guidedTracks = [
  { id: 'study-checklist-web', name: 'Web Development', outcome: 'Build a study checklist and test adding, completing, and reloading tasks.' },
  { id: 'clear-action-email', name: 'Communication', outcome: 'Write a clear request and revise the message using the rubric.' },
  { id: 'event-poster-hierarchy', name: 'UI/UX Design', outcome: 'Design an event poster and test whether someone can read the essential details at a glance.' },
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
