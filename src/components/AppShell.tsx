import { lazy, Suspense, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, Link } from 'react-router-dom'
import { Briefcase, Code2, Compass, Flag, LayoutGrid, ListChecks, PanelLeft, PanelLeftClose, Search, Settings, Sparkles, TriangleAlert, X } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { cn } from '../lib/utils'
import { Button } from './ui'
import { ShellDialog } from './ShellDialog'

const WorkspaceSearch = lazy(() => import('./WorkspaceSearch'))
const SIDEBAR_KEY = 'doloop:sidebar:v1'
const groups = [
  { label: 'Practice', items: [
    { to: '/app', label: 'Overview', icon: LayoutGrid, end: true },
    { to: '/journey', label: 'Learning path', icon: Flag },
    { to: '/web-pilot', label: 'Web Development Pilot', icon: Code2 },
    { to: '/level-1', label: 'Level 1 · Guided', icon: Flag },
    { to: '/explore', label: 'Explore skills', icon: Compass },
    { to: '/challenges', label: 'Challenges', icon: ListChecks },
  ] },
  { label: 'Workspace', items: [
    { to: '/portfolio', label: 'Portfolio', icon: Briefcase },
    { to: '/mentor', label: 'AI Mentor', icon: Sparkles },
  ] },
]

function Logo({ iconOnly = false, onClick }: { iconOnly?: boolean; onClick?: () => void }) {
  return (
    <Link to="/" onClick={onClick} className="flex h-10 items-center gap-2 text-[15px] font-semibold tracking-[0.08em]" aria-label="DOLOOP home">
      <svg width="29" height="29" viewBox="0 0 32 32" className="shrink-0 rounded-control bg-accent/10 text-accent" aria-hidden>
        <path d="M22.5 11.2A8 8 0 1 0 24 16" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
      </svg>
      {!iconOnly && 'DOLOOP'}
    </Link>
  )
}

function Sidebar({ compact = false, close, showSearch }: { compact?: boolean; close?: () => void; showSearch: () => void }) {
  const { state: { settings } } = useApp()
  const label = settings.displayName.trim()
  const link = ({ isActive }: { isActive: boolean }) => cn(
    'flex min-h-11 items-center gap-2.5 rounded-control text-sm transition-colors',
    compact ? 'justify-center px-0' : 'px-2.5',
    isActive ? 'bg-ink-raised font-medium text-text' : 'text-text-2 hover:bg-ink-hover hover:text-text',
  )
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <button type="button" aria-label="Search DOLOOP" title="Search DOLOOP (Ctrl or Command + K)" onClick={showSearch} className={cn('mb-4 flex min-h-11 shrink-0 items-center gap-2 rounded-control border border-ink-line bg-ink-card text-sm text-text-2 hover:bg-ink-hover', compact ? 'justify-center' : 'px-2.5')}>
        <Search size={17} className="shrink-0" aria-hidden />
        {!compact && <><span className="flex-1 text-left">Search</span><kbd aria-hidden className="hidden lg:inline rounded border border-ink-line px-1 text-[10px] text-text-3">Ctrl / ⌘ K</kbd></>}
      </button>
      <nav aria-label="Main" className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {groups.map((group, index) => (
          <div key={group.label} className={index ? 'mt-5 border-t border-ink-line pt-4' : ''}>
            {!compact && <p className="mb-1 px-2.5 text-xs font-medium text-text-3">{group.label}</p>}
            <ul className="space-y-0.5">
              {group.items.map(item => <li key={item.to}>
                <NavLink to={item.to} end={item.end} className={link} onClick={close} aria-label={item.label} title={compact ? item.label : undefined}>
                  <item.icon size={17} strokeWidth={1.65} className="shrink-0" aria-hidden />
                  {!compact && item.label}
                </NavLink>
              </li>)}
            </ul>
          </div>
        ))}
      </nav>
      <div className="mt-3 shrink-0 border-t border-ink-line pt-3">
        <NavLink to="/settings" className={link} onClick={close} aria-label="Settings" title={compact ? 'Settings' : undefined}>
          {compact ? <Settings size={18} aria-hidden /> : <>
            <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-accent/15 text-xs font-semibold text-accent">
              {label ? Array.from(label)[0].toUpperCase() : <Settings size={14} />}
            </span>
            <span className="min-w-0 flex-1"><span className="block truncate font-medium text-text">{label || 'Settings'}</span>
              <span className="block truncate text-[11px] text-text-3">{label ? 'Settings' : 'On this browser'}</span></span>
          </>}
        </NavLink>
      </div>
    </div>
  )
}

export function AppShell() {
  const [drawer, setDrawer] = useState(false)
  const [search, setSearch] = useState(false)
  const [compact, setCompact] = useState(() => {
    try { return localStorage.getItem(SIDEBAR_KEY) === 'compact' } catch { return false }
  })
  const { pathname } = useLocation()
  const { storageIssue, dismissStorageIssue } = useApp()
  const showSearch = () => { setDrawer(false); setSearch(true) }

  useEffect(() => { setDrawer(false); setSearch(false); window.scrollTo(0, 0) }, [pathname])
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)')
    const resize = () => { if (media.matches) setDrawer(false) }
    const keyboard = (event: KeyboardEvent) => {
      if (event.defaultPrevented || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== 'k') return
      if (document.querySelector('dialog[open]:not([data-shell-dialog])')) return
      event.preventDefault()
      setDrawer(false)
      setSearch(true)
    }
    document.addEventListener('keydown', keyboard)
    media.addEventListener('change', resize)
    return () => { document.removeEventListener('keydown', keyboard); media.removeEventListener('change', resize) }
  }, [])

  function toggleSidebar() {
    const next = !compact
    setCompact(next)
    try { localStorage.setItem(SIDEBAR_KEY, next ? 'compact' : 'expanded') } catch { /* usable for this visit */ }
  }

  const current = groups.flatMap(group => group.items).find(item => item.to === '/' ? pathname === '/' : pathname === item.to || pathname.startsWith(item.to + '/'))?.label
    ?? (pathname === '/settings' ? 'Settings' : 'Workspace')
  return (
    <div className={cn('min-h-screen lg:grid', compact ? 'lg:grid-cols-[64px_minmax(0,1fr)]' : 'lg:grid-cols-[248px_minmax(0,1fr)]')}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-control focus:bg-text focus:px-3 focus:py-2 focus:text-ink-deep">Skip to content</a>
      <aside aria-label="DOLOOP sidebar" className={cn('no-print sticky top-0 hidden h-dvh min-h-0 flex-col border-r border-ink-line bg-ink-deep py-3 lg:flex', compact ? 'px-2' : 'px-3')}>
        <div className={cn('mb-3 flex items-center', compact ? 'justify-center' : 'justify-between px-1')}>
          <Logo iconOnly={compact} />
          {!compact && <Button variant="ghost" size="sm" aria-label="Collapse sidebar" title="Collapse sidebar" onClick={toggleSidebar}><PanelLeftClose size={18} aria-hidden /></Button>}
        </div>
        <Sidebar compact={compact} showSearch={showSearch} />
      </aside>
      <div className="min-w-0">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-ink-line bg-ink-page px-3 sm:px-5 lg:px-7">
          <div className="flex min-w-0 items-center gap-2">
            <Button variant="ghost" size="sm" className="lg:hidden" aria-label="Open menu" aria-expanded={drawer} onClick={() => setDrawer(true)}><PanelLeft size={20} aria-hidden /></Button>
            <div className="lg:hidden"><Logo /></div>
            {compact && <Button variant="ghost" size="sm" className="hidden lg:inline-flex" aria-label="Expand sidebar" title="Expand sidebar" onClick={toggleSidebar}><PanelLeft size={19} aria-hidden /></Button>}
            <span className="hidden truncate text-sm font-medium text-text-2 lg:block">{current}</span>
          </div>
          <Button variant="ghost" size="sm" className="lg:hidden" aria-label="Search DOLOOP" onClick={showSearch}><Search size={20} aria-hidden /></Button>
          <span className="hidden text-xs text-text-3 lg:block">Practice workspace</span>
        </header>
        {drawer && <ShellDialog label="Menu" onClose={() => setDrawer(false)} className="inset-y-0 left-0 h-dvh max-h-none w-[min(18rem,calc(100vw-2rem))] max-w-none border-y-0 border-l-0 bg-ink-deep p-0 shadow-2xl">
          <div className="flex h-full min-h-0 flex-col p-3">
            <div className="mb-3 flex items-center justify-between px-1">
              <Logo onClick={() => setDrawer(false)} />
              <Button data-initial-focus variant="ghost" size="sm" aria-label="Close menu" onClick={() => setDrawer(false)}><X size={19} aria-hidden /></Button>
            </div>
            <Sidebar close={() => setDrawer(false)} showSearch={showSearch} />
          </div>
        </ShellDialog>}
        {search && <Suspense fallback={null}><WorkspaceSearch onClose={() => setSearch(false)} /></Suspense>}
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
        <main id="main" className="mx-auto w-full max-w-[1280px] animate-rise px-4 py-7 sm:px-6 lg:px-8 lg:py-9" key={pathname}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
