import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import type {
  ChatMessage, Evaluation, EvalResult, Progress, Settings, Status, Submission, Visibility,
} from '../types'
import { getChallenge } from '../data'
import { readTriageRuns, TRIAGE_CHALLENGE_ID, type TriageRuns } from '../lib/triageLab'
import { MAX_DEBUG_ENTRIES, readDebugEntries, readDebugInput, type DebugInput } from '../lib/debugJournal'
import { applyCloudWorkspaceDraft, type WorkspaceSnapshot } from '../lib/workspaceDraftSync'
import { applyWorkspaceRecovery, type WorkspaceRecovery } from '../lib/workspaceRecovery'
import { readSourceCheck, type SourceCheck } from '../lib/sourceCheck'
import { VIDEO_CHALLENGE_ID } from '../lib/videoCheck'
import { uid } from '../lib/utils'
import { latestResult } from '../lib/progress'
import { readStitchSource, STITCH_REFLECTION_LIMIT } from '../lib/StitchPractice'

const KEY = 'doloop:v1'
const RECOVERY = KEY + ':tab-recovery'
class TabConflict extends Error {}

function recoveries(): string[] {
  try {
    return Object.keys(sessionStorage).filter(key => key.startsWith(RECOVERY + ':'))
  } catch { return [] }
}

function clearRecoveries() {
  for (const key of recoveries()) sessionStorage.removeItem(key)
}

export interface State {
  v: 1
  settings: Settings
  progress: Record<string, Progress>
  chats: Record<string, ChatMessage[]>
}

const initial = (): State => ({
  v: 1,
  settings: { displayName: '', mentorLanguage: 'auto', demoMode: false },
  progress: {},
  chats: {},
})

type Action =
  | { t: 'replace'; state: State }
  | { t: 'start'; id: string }
  | { t: 'toggleStep'; id: string; stepId: string }
  | { t: 'notes'; id: string; notes: string }
  | { t: 'hint'; id: string }
  | { t: 'draft'; id: string; draft: Progress['draft'] }
  | { t: 'debugAdd'; id: string; input: DebugInput; entryId: string }
  | { t: 'debugRemove'; id: string; entryId: string }
  | { t: 'sourceCheck'; check?: SourceCheck }
  | { t: 'triage'; runs: TriageRuns }
  | { t: 'submit'; id: string; submission: Submission; rules: EvalResult }
  | { t: 'aiEval'; id: string; submissionId: string; ai: EvalResult }
  | { t: 'revise'; id: string }
  | { t: 'complete'; id: string; reflection?: string }
  | { t: 'visibility'; id: string; visibility: Visibility }
  | { t: 'settings'; patch: Partial<Settings> }
  | { t: 'chat'; key: string; messages: ChatMessage[] }

const now = () => new Date().toISOString()

function touch(p: Progress, patch: Partial<Progress>): Progress {
  return { ...p, ...patch, updatedAt: now() }
}

function reducer(state: State, a: Action): State {
  const upd = (id: string, fn: (p: Progress) => Progress): State => {
    const p = state.progress[id]
    return p ? { ...state, progress: { ...state.progress, [id]: fn(p) } } : state
  }
  switch (a.t) {
    case 'replace':
      return a.state
    case 'start': {
      if (state.progress[a.id] || !getChallenge(a.id)) return state
      const at = now()
      const p: Progress = {
        challengeId: a.id, status: 'in_progress', startedAt: at, updatedAt: at, stepsDone: [], notes: '',
        hintsRevealed: 0, submissions: [], evaluations: {}, visibility: 'private',
        events: [{ type: 'started', at }],
      }
      return { ...state, progress: { ...state.progress, [a.id]: p } }
    }
    case 'toggleStep':
      return upd(a.id, (p) =>
        touch(p, { stepsDone: p.stepsDone.includes(a.stepId) ? p.stepsDone.filter((s) => s !== a.stepId) : [...p.stepsDone, a.stepId] }))
    case 'notes':
      return upd(a.id, (p) => touch(p, { notes: a.notes }))
    case 'hint': {
      const limit = getChallenge(a.id)?.hints.length ?? 0
      return upd(a.id, (p) => p.hintsRevealed < limit && (p.status === 'in_progress' || p.status === 'revision')
        ? touch(p, { hintsRevealed: p.hintsRevealed + 1 }) : p)
    }
    case 'debugAdd':
      return upd(a.id, (p) => {
        const input = readDebugInput(a.input)
        const journal = p.debugJournal ?? []
        if (!input || (p.status !== 'in_progress' && p.status !== 'revision') ||
            journal.length >= MAX_DEBUG_ENTRIES || journal.some(entry => entry.id === a.entryId)) return p
        return touch(p, { debugJournal: [...journal, { ...input, id: a.entryId, at: now(), version: p.submissions.length + 1 }] })
      })
    case 'debugRemove':
      return upd(a.id, (p) => p.status === 'in_progress' || p.status === 'revision'
        ? touch(p, { debugJournal: p.debugJournal?.filter(entry => entry.id !== a.entryId) }) : p)
    case 'sourceCheck':
      return upd(VIDEO_CHALLENGE_ID, (p) => p.status === 'in_progress' || p.status === 'revision'
        ? touch(p, { sourceCheck: readSourceCheck(a.check) }) : p)
    case 'triage':
      return upd(TRIAGE_CHALLENGE_ID, (p) => p.status === 'in_progress' || p.status === 'revision' ? touch(p, { triageRuns: a.runs }) : p)
    case 'draft':
      return upd(a.id, (p) => touch(p, { draft: a.draft }))
    case 'submit':
      return upd(a.id, (p) =>
        touch(p, {
          status: 'submitted',
          submissions: [...p.submissions, a.submission],
          evaluations: { ...p.evaluations, [a.submission.id]: { submissionId: a.submission.id, rules: a.rules } },
          draft: undefined,
          events: [...p.events, { type: 'submitted', at: a.submission.submittedAt, version: a.submission.version }],
        }))
    case 'aiEval':
      return upd(a.id, (p) => {
        const ev = p.evaluations[a.submissionId]
        if (!ev) return p
        const next: Evaluation = { ...ev, ai: a.ai }
        return touch(p, { evaluations: { ...p.evaluations, [a.submissionId]: next } })
      })
    case 'revise':
      return upd(a.id, (p) =>
        p.status === 'submitted' ? touch(p, { status: 'revision', events: [...p.events, { type: 'revision', at: now() }] }) : p)
    case 'complete':
      return upd(a.id, (p) => {
        if (p.status !== 'submitted' || !latestResult(p)?.result.passed) return p
        const at = now()
        const practiceReflection = a.reflection?.trim().slice(0, STITCH_REFLECTION_LIMIT) || undefined
        return touch(p, { status: 'completed', completedAt: at, practiceReflection, visibility: 'portfolio', events: [...p.events, { type: 'completed', at }] })
      })
    case 'visibility':
      return upd(a.id, (p) => touch(p, { visibility: a.visibility }))
    case 'settings':
      return { ...state, settings: { ...state.settings, ...a.patch } }
    case 'chat':
      return { ...state, chats: { ...state.chats, [a.key]: a.messages.slice(-60) } }
  }
}

/** Defensive load: anything that does not look right falls back to an empty state. */
function load(): { state: State; corrupted: boolean; unavailable: boolean; raw: string | null } {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(KEY)
    if (!raw) return { state: initial(), corrupted: false, unavailable: false, raw }
    const data = JSON.parse(raw) as Partial<State>
    if (data?.v !== 1 || typeof data.progress !== 'object' || data.progress === null) throw new Error('shape')
    const base = initial()
    // Older versions wrote language: 'en' for everyone, regardless of preference.
    const settings = { ...base.settings, ...data.settings }
    if (!['auto', 'en', 'hi', 'hinglish'].includes(settings.mentorLanguage)) settings.mentorLanguage = 'auto'
    if (typeof settings.displayName !== 'string') settings.displayName = ''
    settings.demoMode = settings.demoMode === true
    const chats: State['chats'] = {}
    for (const [key, messages] of Object.entries(data.chats ?? {})) {
      if (!Array.isArray(messages)) continue
      chats[key] = messages.filter(m => m && typeof m.id === 'string' &&
        typeof m.content === 'string' && (m.role === 'user' || m.role === 'assistant'))
    }
    const progress: Record<string, Progress> = {}
    for (const [id, p] of Object.entries(data.progress)) {
      if (p && getChallenge(id) && typeof p.status === 'string') {
        progress[id] = { ...p, sourceCheck: id === VIDEO_CHALLENGE_ID ? readSourceCheck(p.sourceCheck) : undefined, debugJournal: readDebugEntries(p.debugJournal), triageRuns: id === TRIAGE_CHALLENGE_ID ? readTriageRuns(p.triageRuns) : undefined, submissions: (p.submissions ?? []).map(submission => ({ ...submission, practiceSource: readStitchSource(submission.practiceSource) })), draft: p.draft && { ...p.draft, practiceSource: readStitchSource(p.draft.practiceSource) }, practiceReflection: typeof p.practiceReflection === 'string' ? p.practiceReflection.slice(0, STITCH_REFLECTION_LIMIT) : undefined, evaluations: p.evaluations ?? {}, stepsDone: p.stepsDone ?? [], events: p.events ?? [], notes: p.notes ?? '', hintsRevealed: p.hintsRevealed ?? 0, visibility: p.visibility ?? 'private' }
      }
    }
    return {
      state: { v: 1, settings, progress, chats },
      corrupted: false,
      unavailable: false,
      raw,
    }
  } catch (e) {
    const unavailable = e instanceof DOMException
    if (!unavailable) {
      try {
        if (raw) localStorage.setItem(`${KEY}:backup`, raw)
      } catch { /* ignore */ }
    }
    return { state: initial(), corrupted: !unavailable, unavailable, raw }
  }
}

interface Ctx {
  state: State
  saving: boolean
  recovered: string[]
  discardRecovery(key: string): void
  storageIssue: 'conflict' | 'corrupted' | 'unavailable' | 'write_failed' | null
  dismissStorageIssue(): void
  startChallenge(id: string): void
  toggleStep(id: string, stepId: string): void
  setNotes(id: string, notes: string): void
  revealHint(id: string): void
  saveDraft(id: string, draft: Progress['draft']): void
  addDebugEntry(id: string, input: DebugInput): void
  removeDebugEntry(id: string, entryId: string): void
  saveSourceCheck(check?: SourceCheck): void
  saveTriageRun(runs: TriageRuns): void
  submit(id: string, submission: Submission, rules: EvalResult): void
  saveAiEvaluation(id: string, submissionId: string, ai: EvalResult): void
  requestRevision(id: string): void
  complete(id: string, reflection?: string): void
  setVisibility(id: string, v: Visibility): void
  updateSettings(patch: Partial<Settings>): void
  setChat(key: string, messages: ChatMessage[]): void
  applyCloudDraft(id: string, owner: string, draft: WorkspaceSnapshot, expected: WorkspaceSnapshot | null): boolean
  resetAll(): void
  restoreWorkspaces(recovery: WorkspaceRecovery): number | string
  exportJson(): string
  statusOf(id: string): Status | 'not_started'
}

const AppCtx = createContext<Ctx | null>(null)

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [loaded] = useState(load)
  const lastSaved = useRef(loaded.raw)
  const [state, dispatch] = useReducer(reducer, loaded.state)
  const [issue, setIssue] = useState<Ctx['storageIssue']>(
    loaded.corrupted ? 'corrupted' : loaded.unavailable ? 'unavailable' : null,
  )
  const [recovered, setRecovered] = useState(recoveries)
  const [recoveryKey] = useState(() => RECOVERY + ':' + uid())
  const [persisted, setPersisted] = useState(loaded.state)
  const written = useRef(loaded.state)
  const erasedElsewhere = useRef(false)
  const latest = useRef(state)
  latest.current = state
  const save = useCallback((next: State) => {
    if (localStorage.getItem(KEY) !== lastSaved.current) throw new TabConflict()
    const raw = JSON.stringify(next)
    localStorage.setItem(KEY, raw)
    lastSaved.current = raw
    written.current = next
    setPersisted(next)
    setIssue(old => old === 'write_failed' || old === 'conflict' ? null : old)
    try { sessionStorage.removeItem(recoveryKey) } catch { /* Session storage may be blocked. */ }
  }, [recoveryKey])

  // Failed writes stay separate from the shared workspace, including on reload.
  const flush = useCallback(() => {
    if (latest.current === written.current) return
    try {
      save(latest.current)
    } catch (error) {
      setIssue(error instanceof TabConflict ? 'conflict' : 'write_failed')
      if (erasedElsewhere.current) return
      try {
        sessionStorage.setItem(recoveryKey, JSON.stringify(latest.current))
      } catch { /* Direct download remains available if this tab has no storage. */ }
    }
  }, [save, recoveryKey])

  useEffect(() => {
    if (state === written.current) return
    const timer = window.setTimeout(flush, 250)
    return () => window.clearTimeout(timer)
  }, [state, flush])

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === KEY || event.key === null) {
        if (event.newValue === null) {
          erasedElsewhere.current = true
          clearRecoveries()
          setRecovered([])
        }
        if (event.newValue !== lastSaved.current) setIssue('conflict')
      }
    }
    const onHide = () => { if (document.hidden) flush() }
    window.addEventListener('storage', onStorage)
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', onHide)
    }
  }, [flush])

  const value = useMemo<Ctx>(
    () => ({
      state,
      storageIssue: issue,
      saving: state !== persisted,
      recovered,
      discardRecovery: key => {
        if (!recovered.includes(key)) return
        sessionStorage.removeItem(key)
        setRecovered(items => items.filter(item => item !== key))
      },
      dismissStorageIssue: () => setIssue(null),
      startChallenge: (id) => dispatch({ t: 'start', id }),
      toggleStep: (id, stepId) => dispatch({ t: 'toggleStep', id, stepId }),
      setNotes: (id, notes) => dispatch({ t: 'notes', id, notes }),
      revealHint: (id) => dispatch({ t: 'hint', id }),
      addDebugEntry: (id, input) => dispatch({ t: 'debugAdd', id, input, entryId: uid() }),
      removeDebugEntry: (id, entryId) => dispatch({ t: 'debugRemove', id, entryId }),
      saveSourceCheck: check => dispatch({ t: 'sourceCheck', check }),
      saveTriageRun: (runs) => dispatch({ t: 'triage', runs }),
      saveDraft: (id, draft) => dispatch({ t: 'draft', id, draft }),
      submit: (id, submission, rules) => dispatch({ t: 'submit', id, submission, rules }),
      saveAiEvaluation: (id, submissionId, ai) => dispatch({ t: 'aiEval', id, submissionId, ai }),
      requestRevision: (id) => dispatch({ t: 'revise', id }),
      complete: (id, reflection) => dispatch({ t: 'complete', id, reflection }),
      setVisibility: (id, visibility) => dispatch({ t: 'visibility', id, visibility }),
      updateSettings: (patch) => dispatch({ t: 'settings', patch }),
      setChat: (key, messages) => dispatch({ t: 'chat', key, messages }),
      applyCloudDraft: (id, owner, draft, expected) => {
        const current = latest.current
        const progress = applyCloudWorkspaceDraft(current.progress[id], id, owner, draft, expected, now())
        if (!progress) return false
        const next = { ...current, progress: { ...current.progress, [id]: progress } }
        try {
          save(next)
          latest.current = next
          dispatch({ t: 'replace', state: next })
          return true
        } catch {
          setIssue(cur => cur ?? 'write_failed')
          return false
        }
      },
      resetAll: () => {
        clearRecoveries()
        // Let Settings report failed removal. A pending save must not restore deleted data.
        localStorage.removeItem(KEY)
        lastSaved.current = null
        const next = initial()
        written.current = latest.current = next
        setPersisted(next)
        erasedElsewhere.current = false
        setRecovered([])
        setIssue(null)
        dispatch({ t: 'replace', state: next })
      },
      restoreWorkspaces: (recovery) => {
        const current = latest.current
        const { progress, count } = applyWorkspaceRecovery(current.progress, recovery, now())
        if (!count) return 0
        try {
          if (localStorage.getItem(KEY) !== lastSaved.current) {
            return 'Saved data changed outside this tab. Close other DELETUTO tabs, reload, and preview the backup again.'
          }
          const next = { ...current, progress }
          save(next)
          latest.current = next
          dispatch({ t: 'replace', state: next })
          return count
        } catch {
          return 'This browser could not save the recovered workspaces. No workspaces were added.'
        }
      },
      exportJson: () => JSON.stringify(state, null, 2),
      statusOf: (id) => state.progress[id]?.status ?? 'not_started',
    }),
    [state, issue, save, persisted, recovered],
  )
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>
}

export function useApp() {
  const ctx = useContext(AppCtx)
  if (!ctx) throw new Error('useApp must be used inside AppStoreProvider')
  return ctx
}

/** Stable helper used by pages that need a fresh id for submissions. */
export const newSubmissionId = () => uid()
export const useStableCallback = <T extends (...a: never[]) => unknown>(fn: T) => {
  const ref = useRef(fn)
  ref.current = fn
  return useCallback(((...args: never[]) => ref.current(...args)) as T, [])
}
