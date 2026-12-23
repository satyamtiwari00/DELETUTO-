import { Bulletin, OwnerLink } from './Bulletin'
import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, Link } from 'react-router-dom'
import { BadgeCheck, ChartNoAxesCombined, Code2, Contrast, Flag, House, Instagram, LifeBuoy, PanelLeft, PanelLeftClose, Plus, Route, Search, Settings, Sparkles, Terminal, TriangleAlert, X } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { cn } from '../lib/utils'
import { Button } from './ui'
import { ShellDialog } from './ShellDialog'
import { DoloopMark } from './DoloopMark'
import { chooseTheme } from '../lib/appearance'
import { SUPPORT_EMAIL, supportMail, INSTAGRAM_URL } from '../lib/contact'


const WorkspaceSearch = lazy(() => import('./WorkspaceSearch'))
const SidebarAccountStatus = lazy(() => import('./SidebarAccountStatus'))
const SIDEBAR_KEY = 'doloop:sidebar:v1'
const groups = [
  { label: '', items: [
    { to: '/app', label: 'Overview', icon: House, end: true },
    { to: '/explore', label: 'Learning Paths', icon: Route },
    { to: '/challenges', label: 'Challenges', icon: Terminal },
    { to: '/mentor', label: 'AI Mentor', icon: Sparkles },
    { to: '/portfolio', label: 'My Evidence', icon: BadgeCheck },
    { to: '/progress', label: 'Progress', icon: ChartNoAxesCombined },
    { to: '/settings', label: 'Settings', icon: Settings },
  ] },
  { label: 'Practice shortcuts', items: [
    { to: '/journey', label: 'My learning path', icon: Flag },
    { to: '/web-pilot', label: 'Free Web Development Path', icon: Code2 },
  ] },
]

function Logo({ iconOnly = false, onClick }: { iconOnly?: boolean; onClick?: () => void }) {
  return (
    <Link to="/" onClick={onClick} className="flex h-10 items-center gap-2 text-[15px] font-semibold tracking-[0.08em]" aria-label="DELETUTO home">
      <DoloopMark full={!iconOnly} className={iconOnly ? 'size-7' : ''} />
    </Link>
  )
}

function Sidebar({ compact = false, close, showSearch, showHelp }: { compact?: boolean; close?: () => void; showSearch: () => void; showHelp: () => void }) {
  const { state: { settings } } = useApp()
  const label = settings.displayName.trim()
  const link = ({ isActive }: { isActive: boolean }) => cn(
    'flex min-h-11 items-center gap-2.5 rounded-control text-sm transition-colors',
    compact ? 'justify-center px-0' : 'px-2.5',
    isActive ? 'bg-accent/10 font-medium text-accent' : 'text-text-2 hover:bg-ink-hover hover:text-text',
  )
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Link to="/challenges" onClick={close} aria-label="New Practice" title={compact ? 'New Practice' : undefined}
        className={cn('mb-3 flex min-h-11 shrink-0 items-center gap-2 rounded-control bg-text text-sm font-semibold text-ink-deep hover:bg-text-2', compact ? 'justify-center' : 'px-2.5')}>
        <Plus size={18} aria-hidden />{!compact && 'New Practice'}
      </Link>
      <button type="button" aria-label="Search DELETUTO" title="Search DELETUTO (Ctrl or Command + K)" onClick={showSearch} className={cn('mb-4 flex min-h-11 shrink-0 items-center gap-2 rounded-control border border-ink-line bg-ink-card text-sm text-text-2 hover:bg-ink-hover', compact ? 'justify-center' : 'px-2.5')}>
        <Search size={17} className="shrink-0" aria-hidden />
        {!compact && <><span className="flex-1 text-left">Search</span><kbd aria-hidden className="hidden lg:inline rounded border border-ink-line px-1 text-[10px] text-text-3">Ctrl / ⌘ K</kbd></>}
      </button>
      <nav aria-label="Main" className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {groups.map((group, index) => (
          <div key={group.label} className={index ? 'mt-5 border-t border-ink-line pt-4' : ''}>
            {!compact && group.label && <p className="mb-1 px-2.5 text-xs font-medium text-text-3">{group.label}</p>}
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
        <button type="button" aria-label="Toggle dark or light theme" title="Toggle dark or light theme"
          className={link({ isActive: false }) + ' w-full text-left'} onClick={() => chooseTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light')}>
          <Contrast size={17} aria-hidden />{!compact && 'Theme'}
        </button>
        <button type="button" aria-label="Help and feedback" className={link({ isActive: false }) + ' w-full text-left'} onClick={showHelp}>
          <LifeBuoy size={17} aria-hidden />{!compact && 'Help and feedback'}
        </button>
        {!compact && <Link to="/settings#profile" onClick={close} className="mt-2 flex items-center gap-2.5 border-t border-ink-line px-2.5 pt-3 text-sm">
          <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-ink-raised text-xs font-semibold text-accent">{label ? Array.from(label)[0].toUpperCase() : 'D'}</span>
          <span className="min-w-0"><span className="block truncate font-medium">{label || 'Your workspace'}</span><span className="block text-[11px] text-text-3"><Suspense fallback="Account & settings"><SidebarAccountStatus /></Suspense></span></span>
        </Link>}

      </div>
    </div>
  )
}

export function AppShell() {
  const [drawer, setDrawer] = useState(false)
  const [search, setSearch] = useState(false)
  const [help, setHelp] = useState(false)
  const [compact, setCompact] = useState(() => {
    try { return localStorage.getItem(SIDEBAR_KEY) === 'compact' } catch { return false }
  })
  const { pathname } = useLocation()
  const { storageIssue, dismissStorageIssue, exportJson, recovered, discardRecovery } = useApp()
  function downloadCopy(raw: string | null) {
    if (!raw) return
    const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'deletuto-recovery-' + Date.now() + '.json'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const showSearch = () => { setDrawer(false); setHelp(false); setSearch(true) }
  const showHelp = () => { setDrawer(false); setSearch(false); setHelp(true) }

  // Finish route-change cleanup before the newly rendered page can accept a shortcut.
  useLayoutEffect(() => { setDrawer(false); setSearch(false); setHelp(false); window.scrollTo(0, 0) }, [pathname])
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)')
    const resize = () => { if (media.matches) setDrawer(false) }
    const keyboard = (event: KeyboardEvent) => {
      if (event.defaultPrevented || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== 'k') return
      if (document.querySelector('dialog[open]:not([data-shell-dialog])')) return
      event.preventDefault()
      setDrawer(false)
      setHelp(false)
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
      <aside aria-label="DELETUTO sidebar" className={cn('no-print sticky top-0 hidden h-dvh min-h-0 flex-col border-r border-ink-line bg-ink-deep py-3 lg:flex', compact ? 'px-2' : 'px-3')}>
        <div className={cn('mb-3 flex items-center', compact ? 'justify-center' : 'justify-between px-1')}>
          <Logo iconOnly={compact} />
          {!compact && <Button variant="ghost" size="sm" aria-label="Collapse sidebar" title="Collapse sidebar" onClick={toggleSidebar}><PanelLeftClose size={18} aria-hidden /></Button>}
        </div>
        <Sidebar compact={compact} showSearch={showSearch} showHelp={showHelp} />
      </aside>
      <div className="flex min-h-screen min-w-0 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-ink-line bg-ink-page px-3 sm:px-5 lg:px-7">
          <div className="flex min-w-0 items-center gap-2">
            <Button variant="ghost" size="sm" className="lg:hidden" aria-label="Open menu" aria-expanded={drawer} onClick={() => setDrawer(true)}><PanelLeft size={20} aria-hidden /></Button>
            <div className="lg:hidden"><Logo /></div>
            {compact && <Button variant="ghost" size="sm" className="hidden lg:inline-flex" aria-label="Expand sidebar" title="Expand sidebar" onClick={toggleSidebar}><PanelLeft size={19} aria-hidden /></Button>}
            <span className="hidden truncate text-sm font-medium text-text-2 lg:block">{current}</span>
          </div>
          <Button variant="ghost" size="sm" className="lg:hidden" aria-label="Search DELETUTO" onClick={showSearch}><Search size={20} aria-hidden /></Button>
        </header>
        {drawer && <ShellDialog label="Menu" onClose={() => setDrawer(false)} className="inset-y-0 left-0 h-dvh max-h-none w-[min(18rem,calc(100vw-2rem))] max-w-none border-y-0 border-l-0 bg-ink-deep p-0 shadow-2xl">
          <div className="flex h-full min-h-0 flex-col p-3">
            <div className="mb-3 flex items-center justify-between px-1">
              <Logo onClick={() => setDrawer(false)} />
              <Button data-initial-focus variant="ghost" size="sm" aria-label="Close menu" onClick={() => setDrawer(false)}><X size={19} aria-hidden /></Button>
            </div>
            <Sidebar close={() => setDrawer(false)} showSearch={showSearch} showHelp={showHelp} />
          </div>
        </ShellDialog>}
        {search && <Suspense fallback={null}><WorkspaceSearch onClose={() => setSearch(false)} /></Suspense>}
        {help && <ShellDialog label="Help and feedback" onClose={() => setHelp(false)} className="inset-0 m-auto max-h-[80dvh] w-[min(27rem,calc(100vw-2rem))] rounded-panel p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Help and feedback</h2>
            <Button data-initial-focus type="button" aria-label="Close help" size="sm" variant="ghost" onClick={() => setHelp(false)}><X size={18} aria-hidden /></Button>
          </div>
          <p className="mb-3 text-sm text-text-2">Start a challenge, run its checks, revise and save what you built. Draft sync is available in challenge workspaces; other work stays in this browser.</p>
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-accent">
            <Link to="/web-pilot" onClick={() => setHelp(false)}>Try the free web path</Link>
            <Link to="/settings#your-data" onClick={() => setHelp(false)}>Back up your workspace</Link>
          </div>
          <div className="mt-4 border-t border-ink-line pt-3 text-sm text-text-2">
            <p>Contact us at <a className="break-all text-accent underline" href={supportMail()}>{SUPPORT_EMAIL}</a>.</p>
            <div className="mt-2 flex flex-wrap gap-2"><a className="inline-flex min-h-11 items-center text-accent" href={supportMail('DELETUTO help request')}>Contact support</a><a className="inline-flex min-h-11 items-center text-accent" href={supportMail('DELETUTO feedback')}>Send feedback</a><a className="inline-flex min-h-11 items-center text-accent" href={supportMail('DELETUTO bug report')}>Report a bug</a></div>
            <p className="mt-1 text-xs">Describe the issue without sharing passwords or private project data.</p>
          </div>
        </ShellDialog>}
        {recovered.map((key, index) => <section key={key} className="border-b border-ink-line p-4 text-sm">
          <h2>Unsaved workspace copy {index + 1}</h2>
          <p>This tab kept a separate copy after a save failed. Download it before closing this tab. Your saved workspace has not been replaced.</p>
          <Button size="sm" onClick={() => downloadCopy(sessionStorage.getItem(key))}>Download recovery JSON</Button>
          <Button size="sm" variant="ghost" onClick={() => {
            if (window.confirm('Remove this recovery copy from this tab?')) discardRecovery(key)
          }}>Remove copy</Button>
        </section>)}
        {storageIssue && (
          <div role="alert" className="no-print flex items-start gap-3 border-b border-warn/40 bg-warn/10 px-4 py-3 text-sm sm:px-6 lg:px-8">
            <TriangleAlert size={16} className="mt-0.5 shrink-0 text-warn" aria-hidden />
            <p className="flex-1 text-text-2">
              {storageIssue === 'conflict' && 'Another tab changed your progress. Download this tab’s copy before reloading to see the other version.'}
              {storageIssue === 'corrupted' && 'Saved data could not be read, so DELETUTO started fresh. A backup of the unreadable data was kept in this browser.'}
              {storageIssue === 'unavailable' && 'This browser is blocking local storage, so progress will not be saved after you close the tab.'}
              {storageIssue === 'write_failed' && 'Progress could not be saved to this browser (storage may be full or blocked). Export your data from Settings to keep a copy.'}
            </p>
            {storageIssue === 'corrupted'
              ? <Button size="sm" variant="ghost" onClick={dismissStorageIssue}>Dismiss</Button>
              : <Button size="sm" onClick={() => downloadCopy(exportJson())}>Download this tab</Button>}
          </div>
        )}
        <main id="main" className="mx-auto w-full max-w-[1280px] flex-1 animate-rise px-4 py-7 sm:px-6 lg:px-8 lg:py-9" key={pathname}>
          <Bulletin />
          <Outlet />
        </main>
        <footer aria-label="Workspace support" className="no-print mx-auto w-full max-w-[1280px] border-t border-ink-line px-4 py-3 text-xs text-text-2 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>© 2026 DELETUTO</span>
            <OwnerLink />
            <Link className="py-3 underline" to="/feedback">Feedback and bugs</Link>
            <a className="inline-flex min-h-11 items-center hover:text-accent hover:underline" href={supportMail('DELETUTO help request')}>Contact support</a>
            <a className="inline-flex min-h-11 items-center hover:text-accent hover:underline" href={supportMail('DELETUTO feedback')}>Send feedback</a>
            {INSTAGRAM_URL && <a className="inline-flex min-h-11 items-center gap-2 hover:text-accent hover:underline" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer"><Instagram size={16} aria-hidden />Instagram</a>}
          </div>
        </footer>
      </div>
    </div>
  )
}

