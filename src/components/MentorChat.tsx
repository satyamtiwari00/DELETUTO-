import { Link } from 'react-router-dom'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUp, ChevronDown, Lightbulb, Loader2, RotateCcw, SlidersHorizontal, Sparkles, Square, Trash2, WifiOff } from 'lucide-react'
import type { Challenge, ChatMessage, MentorMode } from '../types'
import { useApp } from '../store/AppStore'
import { getMentorProvider, mentorFeedbackMessage, MentorError } from '../services/mentor'
import { cn, uid } from '../lib/utils'
import { Markdown } from './Markdown'
import { Badge, Button, ConfirmDialog } from './ui'

const MODES: { value: Exclude<MentorMode, 'hint'>; label: string }[] = [
  { value: 'ask', label: 'Ask anything' },
  { value: 'simple', label: 'Explain simply' },
  { value: 'debug', label: 'Debugging' },
  { value: 'guide', label: 'Project guidance' },
]

const MAX_CHARS = 2000

export function MentorChat({ chatKey, challenge, tall = false }: { chatKey: string; challenge?: Challenge; tall?: boolean }) {
  const { state, setChat, updateSettings } = useApp()
  const { settings } = state
  const messages = useMemo(() => state.chats[chatKey] ?? [], [state.chats, chatKey])
  const [mode, setMode] = useState<Exclude<MentorMode, 'hint'>>('ask')
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<MentorError | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const [online, setOnline] = useState(() => navigator.onLine)
  const abortRef = useRef<AbortController | null>(null)
  const logRef = useRef<HTMLDivElement>(null)
  const latest = useRef(messages)
  latest.current = messages

  const hintsUsed = messages.filter((m) => m.role === 'user' && m.mode === 'hint').length
  const nextHint = Math.min(3, hintsUsed + 1) as 1 | 2 | 3

  useEffect(() => () => abortRef.current?.abort(), [])
  useEffect(() => {
    const change = () => setOnline(navigator.onLine)
    window.addEventListener('online', change)
    window.addEventListener('offline', change)
    return () => { window.removeEventListener('online', change); window.removeEventListener('offline', change) }
  }, [])
  const [allowedChat, setAllowedChat] = useState<string | null>(null)
  const hasConsent = settings.demoMode || allowedChat === chatKey
  const canSend = settings.demoMode || (online && hasConsent)
  function stop() {
    abortRef.current?.abort()
    abortRef.current = null
    setLoading(false)
  }
  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [messages.length, loading, error])

  async function run(history: ChatMessage[], useMode: MentorMode, level: 1 | 2 | 3) {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setLoading(true)
    setError(null)
    try {
      const out = await getMentorProvider(settings.demoMode).send(
        { mode: useMode, language: 'en', hintLevel: level, history, challenge },
        controller.signal,
      )
      if (controller.signal.aborted || abortRef.current !== controller) return
      const reply: ChatMessage = { id: uid(), role: 'assistant', content: out.reply, at: new Date().toISOString(), source: out.source, model: out.model, mode: useMode }
      setChat(chatKey, [...history, reply])
    } catch (e) {
      if (controller.signal.aborted) return
      setError(e instanceof MentorError ? e : new MentorError('upstream', 'Something went wrong. Retry.'))
    } finally {
      if (abortRef.current === controller) setLoading(false)
    }
  }

  function send(content: string, useMode: MentorMode, authorize = false) {
    const clean = content.trim()
    // The first send explicitly authorizes coaching; typing alone never sends context.
    if (!clean || loading || (!canSend && !(authorize && online))) return
    if (!canSend && authorize) setAllowedChat(chatKey)
    const level = (useMode === 'hint' ? nextHint : Math.max(1, Math.min(3, hintsUsed))) as 1 | 2 | 3
    const userMsg: ChatMessage = { id: uid(), role: 'user', content: clean, at: new Date().toISOString(), mode: useMode }
    const history = [...latest.current, userMsg]
    setChat(chatKey, history)
    setText('')
    void run(history, useMode, level)
  }

  function retry() {
    const lastUser = [...latest.current].reverse().find((m) => m.role === 'user')
    if (!lastUser || loading || !canSend) return
    const level = Math.max(1, Math.min(3, hintsUsed)) as 1 | 2 | 3
    void run(latest.current, lastUser.mode ?? 'ask', level)
  }

  const starters = challenge
    ? [
        { label: 'Explain this challenge simply', mode: 'simple' as const, text: 'Explain this challenge in simple words. What am I actually being asked to make?' },
        { label: 'What should I do first?', mode: 'guide' as const, text: 'What is the best first step for me to take on this challenge?' },
        { label: 'I am stuck', mode: 'guide' as const, text: 'I am stuck. Ask me what I have tried so far.' },
      ]
    : [
        { label: 'Explain a concept simply', mode: 'simple' as const, text: 'Explain this simply: what is the difference between a process and a project?' },
        { label: 'Help me debug', mode: 'debug' as const, text: 'I have an error in my code and need help debugging it.' },
      ]

  return (
    <div className={cn("mentor-layout flex flex-col", tall && "mentor-layout--full", messages.length === 0 && !loading && "mentor-layout--empty")}>

      {!online && !settings.demoMode && <div role="status" className="flex flex-wrap items-center gap-2 border-b border-ink-line px-4 py-2 text-sm text-text-2">
        <WifiOff size={16} aria-hidden /> Mentor feedback is unavailable offline. Local practice and automated checks still work.
        <Button size="sm" onClick={() => updateSettings({ demoMode: true })}>Switch to demo mode</Button>
      </div>}
      {settings.demoMode && (
        <p className="border-b border-ink-line bg-[rgba(224,168,71,0.08)] px-4 py-2 text-[13px] text-warn">
          Demo mode. Replies are fixed guidance, not AI. Turn it off in Settings to ask the AI mentor.
        </p>
      )}

      <div
        ref={logRef} role="log" aria-live="polite" aria-label="Mentor conversation" tabIndex={0}
        className={cn('mentor-log space-y-4 overflow-y-auto p-4', tall ? 'h-[clamp(17rem,51dvh,34rem)]' : 'h-[420px]')}
      >
        {messages.length === 0 && !loading && (
          <div className="mentor-empty flex h-full flex-col items-start justify-center gap-3">
            {tall && <><span className="mentor-welcome-mark"><Sparkles size={25} aria-hidden /></span><h2>What are you building?</h2></>}
            <p className="max-w-sm text-text-2">
              {challenge ? 'Ask about this challenge, or request a hint. Hints go from a nudge to a partial example, never the full answer.' : 'Ask a question, paste an error, or pick a challenge to get hints tied to it.'}
            </p>
            <div className="flex flex-wrap gap-2">
              {starters.map((s) => (
                <Button key={s.label} size="sm" disabled={!settings.demoMode && !online} onClick={() => { setMode(s.mode); if (canSend) send(s.text, s.mode); else setText(s.text) }}>{s.label}</Button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => (
          <div key={m.id} className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
            <div className={cn('max-w-[92%] min-w-0 break-words rounded-card px-4 py-3 text-sm leading-6', m.role === 'user' ? 'bg-ink-raised text-text' : 'border border-ink-line bg-ink-deep text-text-2')}>
              {m.role === 'assistant' && tall && <p className="mb-1 text-xs font-medium text-accent">{m.mode === 'hint' ? 'Mentor · Progressive hint' : 'Mentor guidance'}</p>}
              {m.role === 'assistant' ? <Markdown text={m.content} /> : <p className="whitespace-pre-wrap">{m.content}</p>}
              {m.role === 'assistant' && m.source === 'demo' && (
                <div className="mt-3"><Badge tone="amber">Demo reply, not AI</Badge></div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div role="status" className="flex items-center gap-2 text-sm text-text-3">
            <Loader2 size={16} className="animate-spin" aria-hidden /> Mentor is thinking
          </div>
        )}

        {error && (
          <div role="alert" className="rounded-card border border-[rgba(239,107,107,0.35)] bg-[rgba(239,107,107,0.06)] p-4 text-sm">
            <p className="font-medium text-text">The mentor could not answer</p>
            <p className="mt-1 text-text-2">{mentorFeedbackMessage(error.code)}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" disabled={!canSend} onClick={retry}><RotateCcw size={14} aria-hidden /> Retry</Button>
              {error.code === 'login_required' && <Link className="inline-flex min-h-9 items-center px-2 font-medium text-accent underline" to={challenge ? '/account?workspace=' + encodeURIComponent(challenge.id) : '/account'}>Sign in</Link>}
              {(error.code === 'login_required' || error.code === 'account_restricted' || error.code === 'not_configured' || error.code === 'unavailable' || error.code === 'daily_quota') && (
                <Button size="sm" variant="primary" onClick={() => { updateSettings({ demoMode: true }); setError(null) }}>Switch to demo mode</Button>
              )}
            </div>
          </div>
        )}
      </div>

      <form
        className="mentor-form p-3"
        onSubmit={(e) => { e.preventDefault(); send(text, mode, true) }}
      >
        <div className="mentor-composer">
        <label htmlFor={`msg-${chatKey}`} className="sr-only">Message to the mentor</label>
        <textarea
          id={`msg-${chatKey}`} value={text} maxLength={MAX_CHARS} rows={2}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(text, mode) } }}
          placeholder={mode === 'debug' ? 'Paste your error and the code around it…' : 'Type your message here…'}
          className="mentor-input"
        />
        <div className="mentor-toolbar">
          <div className="mentor-tools">
            <label className="mentor-mode-control" title="Choose mentor mode">
              <SlidersHorizontal size={18} aria-hidden />
              <select aria-label="Mentor mode" value={mode} onChange={e => setMode(e.target.value as Exclude<MentorMode, 'hint'>)}>
                {MODES.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
              <ChevronDown size={13} aria-hidden />
            </label>
            <span className="mentor-tool-divider" aria-hidden />
            {challenge && (
              <button type="button" className="mentor-icon-button" title={hintsUsed >= 3 ? 'All 3 hints used' : `Hint ${nextHint} of 3`} aria-label={hintsUsed >= 3 ? 'All 3 hints used' : `Hint ${nextHint} of 3`} disabled={loading || !canSend || hintsUsed >= 3} onClick={() => send(`Give me hint ${nextHint} of 3 for this challenge.`, 'hint')}>
                <Lightbulb size={19} aria-hidden /><span className="mentor-hint-count">{nextHint}/3</span>
              </button>
            )}
            <button type="button" className="mentor-icon-button" title="Clear conversation" aria-label="Clear" disabled={messages.length === 0} onClick={() => setConfirmClear(true)}>
              <Trash2 size={18} aria-hidden />
            </button>
          </div>
          <div className="mentor-send-group">
            {text.length > MAX_CHARS - 300 && <span className="tabular font-mono text-xs text-text-3">{text.length}/{MAX_CHARS}</span>}
            {loading ? <button className="mentor-send" type="button" aria-label="Stop response" title="Stop response" onClick={stop}><Square size={16} fill="currentColor" aria-hidden /></button> : <button className="mentor-send" type="submit" aria-label={hasConsent ? "Send" : "Send and allow AI coaching"} title={hasConsent ? "Send" : "Send and allow AI coaching"} disabled={!text.trim() || (!settings.demoMode && !online)} style={!hasConsent ? { width: 'auto', minWidth: 44, borderRadius: 9999, paddingInline: 12, fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap' } : undefined}>
              {hasConsent ? <ArrowUp size={21} strokeWidth={2.6} aria-hidden /> : <span>Send &amp; allow</span>}
            </button>}
          </div>
        </div>
        </div>
        {!settings.demoMode && (
          <div className="mentor-consent mt-2 text-center text-xs leading-5 text-text-2" aria-label="AI privacy notice">
            <p>{allowedChat === chatKey ? 'AI can make mistakes.' : 'By choosing Send & allow, you permit AI coaching.'} The service may process up to six recent messages and challenge text for coaching and safety checks. Leave out private details. <a className="underline" href="/privacy" target="_blank" rel="noopener noreferrer">Privacy</a>{allowedChat === chatKey && <> · <button type="button" className="min-h-8 text-text-3 underline" onClick={() => { stop(); setAllowedChat(null) }}>Withdraw permission</button></>}</p>
          </div>
        )}
      </form>

      <ConfirmDialog
        open={confirmClear} title="Clear this conversation?" confirmLabel="Clear" danger
        body="The messages are removed from this browser and the hint counter resets."
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => { stop(); setError(null); setChat(chatKey, []); setConfirmClear(false) }}
      />
    </div>
  )
}
