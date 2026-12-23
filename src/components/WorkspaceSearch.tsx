import { useMemo, useState } from 'react'
import { ArrowUpRight, Search, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { challenges, getDomain, getSubskill } from '../data'
import { webTasks } from '../lib/webPilot'
import { searchWorkspace, type SearchEntry } from '../lib/workspaceSearch'
import { useApp } from '../store/AppStore'
import { isAvailableChallenge } from '../lib/freePaths'
import { ShellDialog } from './ShellDialog'

const shortcuts: SearchEntry[] = [
  { to: '/web-pilot', title: 'Free Web Development Path', label: 'Practice path', terms: 'HTML CSS beginner' },
  { to: '/free-path/communication', title: 'Free Communication Path', label: 'Practice path', terms: 'writing speaking listening' },
  { to: '/free-path/design', title: 'Free UI/UX Design Path', label: 'Practice path', terms: 'design accessibility' },
  { to: '/level-1', title: 'Level 1 · Guided', label: 'Practice path', terms: 'start beginner' },
  { to: '/explore', title: 'Learning Paths', label: 'Page', terms: 'catalog' },
  { to: '/challenges', title: 'Challenges', label: 'Page', terms: 'catalog' },
  { to: '/portfolio', title: 'My Evidence', label: 'Page', terms: 'proof projects' },
  { to: '/progress', title: 'Progress', label: 'Page', terms: 'activity timeline attempts' },
  { to: '/settings', title: 'Settings', label: 'Page', terms: 'profile theme appearance export backup' },
  { to: '/mentor', title: 'AI Mentor', label: 'Page', terms: 'help' },
]

export default function WorkspaceSearch({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('')
  const { state: { progress } } = useApp()
  const { saved, entries } = useMemo(() => {
    const map = new Map(challenges.filter(challenge => isAvailableChallenge(challenge.id) || !!progress[challenge.id]).map(challenge => {
      const record = progress[challenge.id]
      const step = record?.status
      const domain = getDomain(challenge.domainId)?.name ?? ''
      return [challenge.id, {
        title: challenge.title,
        to: step === 'completed' ? `/portfolio/${challenge.id}` : step === 'submitted' ? `/evaluation/${challenge.id}`
          : step ? `/workspace/${challenge.id}` : `/challenges/${challenge.id}`,
        label: step === 'completed' ? 'Completed project' : step ? 'Your project' : `${domain} challenge`,
        terms: [domain, getSubskill(challenge.domainId, challenge.subskillId)?.name, challenge.level].join(' '),
      }]
    }))
    const recent = Object.values(progress).slice().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .flatMap(({ challengeId }) => map.get(challengeId) ? [map.get(challengeId)!] : [])
    return { saved: recent, entries: [...shortcuts, ...map.values(), ...webTasks.map(task => ({
      title: task.title, to: `/web-pilot/${task.id}`, label: 'Web development task', terms: 'html css',
    }))] }
  }, [progress])
  const hasQuery = !!query.trim()
  const results = searchWorkspace(hasQuery ? entries : [...saved.slice(0, 4), ...shortcuts], query)
  return <ShellDialog label="Search DELETUTO" onClose={onClose} className="inset-x-0 top-[min(14dvh,8rem)] mx-auto max-h-[74dvh] w-[min(38rem,calc(100vw-1.5rem))] max-w-none rounded-panel p-0 shadow-2xl">
    <div className="flex max-h-[74dvh] flex-col">
      <div className="flex items-center gap-3 border-b border-ink-line px-4 focus-within:border-accent">
        <Search size={19} className="shrink-0 text-text-3" aria-hidden />
        <input data-initial-focus aria-label="Search projects and challenges" value={query} onChange={event => setQuery(event.target.value)}
          placeholder="Search projects and challenges…" autoComplete="off" maxLength={120}
          className="min-w-0 flex-1 bg-transparent py-4 text-text placeholder:text-text-3 focus-visible:outline-none"
          onKeyDown={event => {
            if (event.key === 'ArrowDown') {
              const first = event.currentTarget.closest('dialog')?.querySelector<HTMLElement>('ul a')
              if (first) { event.preventDefault(); first.focus() }
            }
          }} />
        <button type="button" className="rounded-control p-2 text-text-2 hover:bg-ink-hover" aria-label="Close search" onClick={onClose}><X size={17} aria-hidden /></button>
      </div>
      <p className="px-4 pb-1 pt-3 text-xs text-text-3" role="status">{hasQuery ? results.length ? `Showing ${results.length} matches` : 'No matches' : saved.length ? 'Recent work and shortcuts' : 'Quick links'}</p>
      <ul className="min-h-0 overflow-y-auto overscroll-contain px-2 pb-2">
        {results.map(item => <li key={item.to}><Link to={item.to} onClick={onClose}
          className="my-0.5 flex min-h-11 items-center gap-3 rounded-control px-3 py-2 text-sm hover:bg-ink-hover focus-visible:outline-offset-[-2px]">
          <div className="min-w-0 flex-1"><p>{item.title}</p><p className="text-xs text-text-3">{item.label}</p></div>
          <ArrowUpRight size={15} className="shrink-0 text-text-3" aria-hidden />
        </Link></li>)}
      </ul>
      {!results.length && <p className="px-4 pb-5 text-sm text-text-2">Try a skill, project title, or “settings”.</p>}
      <p className="border-t border-ink-line px-4 py-2 text-xs text-text-3">Search stays in this browser.</p>
    </div>
  </ShellDialog>
}
