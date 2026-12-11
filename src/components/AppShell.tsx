import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, Link } from 'react-router-dom'
import { Briefcase, Compass, Flag, LayoutGrid, ListChecks, Menu, Settings, Sparkles, X, TriangleAlert } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useMentorStatus } from '../lib/useMentorStatus'
import { cn } from '../lib/utils'
import { Badge, Button } from './ui'

const groups = [
  { label: 'Learn', items: [
    { to: '/', label: 'Overview', icon: LayoutGrid, end: true },
    { to: '/level-1', label: 'Level 1 · Guided', icon: Flag },
    { to: '/explore', label: 'Explore skills', icon: Compass },
    { to: '/challenges', label: 'Challenges', icon: ListChecks },
    { to: '/mentor', label: 'AI Mentor', icon: Sparkles },
  ] },
  { label: 'Proof', items: [{ to: '/portfolio', label: 'Portfolio', icon: Briefcase }] },
]

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5 text-[17px] font-semibold tracking-[0.06em]" aria-label="DOLOOP home">
      <svg width="22" height="22" viewBox="0 0 32 32" className="text-accent" aria-hidden>
        <path d="M22.5 11.2A8 8 0 1 0 24 16" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
      </svg>
      DOLOOP
    </Link>
  )
}

function Nav({ onNavigate }: { onNavigate?: () => void }) {
  const link = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex h-11 items-center gap-2.5 rounded-control px-2.5 text-sm transition-colors duration-150 lg:h-9',
      isActive ? 'bg-accent/15 font-medium text-accent-strong ring-1 ring-inset ring-accent/25' : 'text-text-2 hover:bg-ink-card hover:text-text',
    )
  return (
    <nav aria-label="Main" className="flex flex-1 flex-col">
      {groups.map((g, gi) => (
        <div key={g.label} className={gi ? 'mt-6' : ''}>
          <p className="mb-2 px-2.5 text-xs text-text-3">{g.label}</p>
          <ul className="space-y-0.5">
            {g.items.map((i) => (
              <li key={i.to}>
                <NavLink to={i.to} end={i.end} className={link} onClick={onNavigate}>
                  <i.icon size={16} strokeWidth={1.5} aria-hidden /> {i.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div className="mt-auto pt-6">
        <NavLink to="/settings" className={link} onClick={onNavigate}>
          <Settings size={16} strokeWidth={1.5} aria-hidden /> Settings
        </NavLink>
      </div>
    </nav>
  )
}

function MentorChip() {
  const { state } = useApp()
  const { status } = useMentorStatus()
  if (state.settings.demoMode) return <Link to="/settings"><Badge tone="amber">Mentor: demo mode</Badge></Link>
  if (status === 'checking') return <Badge>Mentor: checking</Badge>
  if (status === 'live') return <Link to="/settings"><Badge tone="teal">Mentor: live</Badge></Link>
  return <Link to="/settings"><Badge tone="red">Mentor: {status === 'unconfigured' ? 'not configured' : 'unavailable'}</Badge></Link>
}

export function AppShell() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const { storageIssue, dismissStorageIssue } = useApp()

  useEffect(() => { setOpen(false); window.scrollTo(0, 0) }, [pathname])

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[256px_1fr]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-control focus:bg-text focus:px-3 focus:py-2 focus:text-ink-deep">Skip to content</a>

      <aside className="no-print sticky top-0 hidden h-screen flex-col border-r border-ink-line bg-ink-deep p-4 lg:flex">
        <div className="mb-8 px-2.5 pt-1"><Logo /></div>
        <Nav />
      </aside>

      <div className="min-w-0">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-ink-line bg-ink-page px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 lg:hidden">
            <Button variant="ghost" size="sm" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}><Menu size={18} aria-hidden /></Button>
            <Logo />
          </div>
          <div className="ml-auto"><MentorChip /></div>
        </header>

        {open && (
          <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
            <button className="absolute inset-0 animate-fade bg-black/60" aria-label="Close menu" onClick={() => setOpen(false)} />
            <div className="absolute inset-y-0 left-0 flex w-[min(18rem,100vw)] animate-fade flex-col bg-ink-deep p-4">
              <div className="mb-6 flex items-center justify-between px-2.5"><Logo />
                <Button variant="ghost" size="sm" aria-label="Close menu" onClick={() => setOpen(false)}><X size={18} aria-hidden /></Button>
              </div>
              <Nav onNavigate={() => setOpen(false)} />
            </div>
          </div>
        )}

        {storageIssue && (
          <div role="alert" className="no-print flex items-start gap-3 border-b border-warn/40 bg-warn/10 px-4 py-3 text-sm sm:px-6 lg:px-8">
            <TriangleAlert size={16} className="mt-0.5 shrink-0 text-warn" aria-hidden />
            <p className="flex-1 text-text-2">
              {storageIssue === 'corrupted' && 'Saved data could not be read, so DOLOOP started fresh. A backup of the unreadable data was kept in this browser.'}
              {storageIssue === 'unavailable' && 'This browser is blocking local storage, so progress will not be saved after you close the tab.'}
              {storageIssue === 'write_failed' && 'Progress could not be saved to this browser (storage may be full or blocked). Export your data from Settings to keep a copy.'}
            </p>
            <Button size="sm" variant="ghost" onClick={dismissStorageIssue}>Dismiss</Button>
          </div>
        )}

        <main id="main" className="mx-auto w-full max-w-[1280px] animate-rise px-4 py-8 sm:px-6 lg:px-8 lg:py-10" key={pathname}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
