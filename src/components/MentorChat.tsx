import { useEffect, useMemo, useRef, useState } from 'react'
import { Lightbulb, Loader2, RotateCcw, SendHorizonal, Trash2 } from 'lucide-react'
import type { Challenge, ChatMessage, Language, MentorMode } from '../types'
import { useApp } from '../store/AppStore'
import { getMentorProvider, MentorError } from '../services/mentor'
import { cn, uid } from '../lib/utils'
import { Markdown } from './Markdown'
import { Badge, Button, ConfirmDialog, Segmented } from './ui'

const MODES: { value: Exclude<MentorMode, 'hint'>; label: string }[] = [
  { value: 'ask', label: 'Ask anything' },
  { value: 'simple', label: 'Explain simply' },
  { value: 'debug', label: 'Debugging' },
  { value: 'guide', label: 'Project guidance' },
]

const LANGS: { value: Language; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी' },
  { value: 'hinglish', label: 'Hinglish' },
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
  const abortRef = useRef<AbortController | null>(null)
  const logRef = useRef<HTMLDivElement>(null)
  const latest = useRef(messages)
  latest.current = messages

  const hintsUsed = messages.filter((m) => m.role === 'user' && m.mode === 'hint').length
  const nextHint = Math.min(3, hintsUsed + 1) as 1 | 2 | 3

  useEffect(() => () => abortRef.current?.abort(), [])
  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages.length, loading, error])

  async function run(history: ChatMessage[], useMode: MentorMode, level: 1 | 2 | 3) {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setLoading(true)
    setError(null)
    try {
      const out = await getMentorProvider(settings.demoMode).send(
        { mode: useMode, language: settings.language, hintLevel: level, history, challenge },
        controller.signal,
      )
      const reply: ChatMessage = { id: uid(), role: 'assistant', content: out.reply, at: new Date().toISOString(), source: out.source, model: out.model, mode: useMode }
      setChat(chatKey, [...latest.current, reply])
    } catch (e) {
      if (controller.signal.aborted) return
      setError(e instanceof MentorError ? e : new MentorError('upstream', 'Something went wrong. Retry.'))
    } finally {
      if (abortRef.current === controller) setLoading(false)
    }
  }

  function send(content: string, useMode: MentorMode) {
    const clean = content.trim()
    if (!clean || loading) return
    const level = (useMode === 'hint' ? nextHint : Math.max(1, Math.min(3, hintsUsed))) as 1 | 2 | 3
    const userMsg: ChatMessage = { id: uid(), role: 'user', content: clean, at: new Date().toISOString(), mode: useMode }
    const history = [...latest.current, userMsg]
    setChat(chatKey, history)
    setText('')
    void run(history, useMode, level)
  }

  function retry() {
    const lastUser = [...latest.current].reverse().find((m) => m.role === 'user')
    if (!lastUser || loading) return
    const level = (lastUser.mode === 'hint' ? Math.max(1, Math.min(3, hintsUsed)) : Math.max(1, Math.min(3, hintsUsed))) as 1 | 2 | 3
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
    <div className="flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-line p-3">
        <Segmented label="Mentor mode" value={mode} options={MODES} onChange={setMode} />
        <div className="flex items-center gap-2">
          <label htmlFor={`lang-${chatKey}`} className="text-[13px] text-text-3">Language</label>
          <select
            id={`lang-${chatKey}`} value={settings.language} onChange={(e) => updateSettings({ language: e.target.value as Language })}
            className="field h-8 w-auto py-0 text-[13px]"
          >
            {LANGS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
          </select>
        </div>
      </div>

      {settings.demoMode && (
        <p className="border-b border-ink-line bg-[rgba(224,168,71,0.08)] px-4 py-2 text-[13px] text-warn">
          Demo mode. Replies are fixed guidance, not AI. Turn it off in Settings to use the live mentor.
        </p>
      )}

      <div
        ref={logRef} role="log" aria-live="polite" aria-label="Mentor conversation" tabIndex={0}
        className={cn('space-y-4 overflow-y-auto p-4', tall ? 'h-[min(60vh,560px)]' : 'h-[420px]')}
      >
        {messages.length === 0 && !loading && (
          <div className="flex h-full flex-col items-start justify-center gap-3">
            <p className="max-w-sm text-text-2">
              {challenge ? 'Ask about this challenge, or request a hint. Hints go from a nudge to a partial example, never the full answer.' : 'Ask a question, paste an error, or pick a challenge to get hints tied to it.'}
            </p>
            <div className="flex flex-wrap gap-2">
              {starters.map((s) => (
                <Button key={s.label} size="sm" onClick={() => { setMode(s.mode); send(s.text, s.mode) }}>{s.label}</Button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => (
          <div key={m.id} className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
            <div className={cn('max-w-[92%] rounded-card px-4 py-3 text-sm leading-6', m.role === 'user' ? 'bg-ink-raised text-text' : 'border border-ink-line bg-ink-deep text-text-2')}>
              {m.role === 'assistant' ? <Markdown text={m.content} /> : <p className="whitespace-pre-wrap">{m.content}</p>}
              {m.role === 'assistant' && (
                <div className="mt-3">
                  {m.source === 'demo' ? <Badge tone="amber">Demo reply, not AI</Badge> : <Badge tone="teal">Live mentor{m.model ? ` · ${m.model}` : ''}</Badge>}
                </div>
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
            <p className="font-medium text-text">{error.code === 'not_configured' ? 'AI Mentor is not configured' : 'The mentor could not answer'}</p>
            <p className="mt-1 text-text-2">{error.message}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {error.code !== 'not_configured' && <Button size="sm" onClick={retry}><RotateCcw size={14} aria-hidden /> Retry</Button>}
              {(error.code === 'not_configured' || error.code === 'unavailable') && (
                <Button size="sm" variant="primary" onClick={() => { updateSettings({ demoMode: true }); setError(null) }}>Switch to demo mode</Button>
              )}
            </div>
          </div>
        )}
      </div>

      <form
        className="border-t border-ink-line p-3"
        onSubmit={(e) => { e.preventDefault(); send(text, mode) }}
      >
        <label htmlFor={`msg-${chatKey}`} className="sr-only">Message to the mentor</label>
        <textarea
          id={`msg-${chatKey}`} value={text} maxLength={MAX_CHARS} rows={3}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(text, mode) } }}
          placeholder={mode === 'debug' ? 'Paste the error message and the code around it' : 'Type your question. Enter sends, Shift+Enter adds a line.'}
          className="field resize-none leading-6"
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {challenge && (
              <Button size="sm" disabled={loading || hintsUsed >= 3} onClick={() => send(`Give me hint ${nextHint} of 3 for this challenge.`, 'hint')}>
                <Lightbulb size={14} aria-hidden /> {hintsUsed >= 3 ? 'All 3 hints used' : `Hint ${nextHint} of 3`}
              </Button>
            )}
            <Button size="sm" variant="ghost" disabled={messages.length === 0} onClick={() => setConfirmClear(true)}>
              <Trash2 size={14} aria-hidden /> Clear
            </Button>
          </div>
          <div className="flex items-center gap-3">
            {text.length > MAX_CHARS - 300 && <span className="tabular font-mono text-xs text-text-3">{text.length}/{MAX_CHARS}</span>}
            <Button variant="primary" size="sm" type="submit" disabled={!text.trim()} loading={loading}>
              <SendHorizonal size={14} aria-hidden /> Send
            </Button>
          </div>
        </div>
      </form>

      <ConfirmDialog
        open={confirmClear} title="Clear this conversation?" confirmLabel="Clear" danger
        body="The messages are removed from this browser and the hint counter resets."
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => { abortRef.current?.abort(); setLoading(false); setError(null); setChat(chatKey, []); setConfirmClear(false) }}
      />
    </div>
  )
}
