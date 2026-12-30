import { Link } from 'react-router-dom'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUp, ChevronDown, Lightbulb, Loader2, RotateCcw, ImagePlus, X, Square, Trash2, WifiOff } from 'lucide-react'
import type { Challenge, ChatMessage, MentorMode } from '../types'
import { useApp } from '../store/AppStore'
import { getMentorProvider, mentorFeedbackMessage, MentorError } from '../services/mentor'
import { cn, uid } from '../lib/utils'
import { prepareMentorImage } from '../services/mentor/image'
import { Markdown } from './Markdown'
import { VoiceTyping } from './VoiceTyping'
import { Badge, Button, ConfirmDialog } from './ui'

const MODES: { value: Exclude<MentorMode, 'hint'>; label: string }[] = [
  { value: 'ask', label: 'Ask anything' },
  { value: 'simple', label: 'Explain simply' },
  { value: 'debug', label: 'Debugging' },
  { value: 'guide', label: 'Project guidance' },
]

const MAX_CHARS = 2000

export function MentorChat({ chatKey, challenge, tall = false, children }: { children?: ReactNode; chatKey: string; challenge?: Challenge; tall?: boolean }) {
  const { state, setChat, updateSettings } = useApp()
  const { settings } = state
  const messages = useMemo(() => state.chats[chatKey] ?? [], [state.chats, chatKey])
  const [mode, setMode] = useState<Exclude<MentorMode, 'hint'>>('ask')
  const [text, setText] = useState('')
  const [voiceBusy, setVoiceBusy] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const [image, setImage] = useState<string>()
  const [sentImage, setSentImage] = useState<{ id: string; url: string }>()
  const [imageError, setImageError] = useState('')
  const [processing, setProcessing] = useState(false)
  async function attach(file: File) {
    setImageError('')
    setProcessing(true)
    setImage(undefined)
    try { setImage(await prepareMentorImage(file)) }
    catch (e) { setImageError(e instanceof DOMException ? 'Cannot read this image.' : String(e)) }
    finally { setProcessing(false) }
  }
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<MentorError | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const [online, setOnline] = useState(() => navigator.onLine)
  const abortRef = useRef<AbortController | null>(null)
  const logRef = useRef<HTMLDivElement>(null)
  const latest = useRef(messages)
  latest.current = messages

  const hintsUsed = messages.filter((m) => m.role === 'assistant' && m.mode === 'hint').length
  const nextHint = Math.min(3, hintsUsed + 1) as 1 | 2 | 3

  useEffect(() => () => abortRef.current?.abort(), [])
  useEffect(() => {
    const change = () => setOnline(navigator.onLine)
    window.addEventListener('online', change)
    window.addEventListener('offline', change)
    return () => { window.removeEventListener('online', change); window.removeEventListener('offline', change) }
  }, [])
  const canSend = !processing && !voiceBusy && (settings.demoMode ? !image : online)
  function stop() {
    abortRef.current?.abort()
    abortRef.current = null
    setLoading(false)
  }
  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [messages.length, loading, error])

  async function run(history: ChatMessage[], useMode: MentorMode, level: 1 | 2 | 3, attachment?: string) {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setLoading(true)
    setError(null)
    try {
      const out = await getMentorProvider(settings.demoMode).send(
        { mode: useMode, language: settings.mentorLanguage, hintLevel: level, history, challenge, image: attachment },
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

  function send(content: string, useMode: MentorMode) {
    const clean = content.trim() || (image ? 'Please explain this image.' : '')
    if (!clean || loading || !canSend) return
    const level = (useMode === 'hint' ? nextHint : Math.max(1, Math.min(3, hintsUsed))) as 1 | 2 | 3
    const userMsg: ChatMessage = { id: uid(), role: 'user', content: clean, at: new Date().toISOString(), mode: useMode }
    const history = [...latest.current, userMsg]
    setChat(chatKey, history)
    setText('')
    if (image) setSentImage({ id: userMsg.id, url: image })
    setImage(undefined)
    void run(history, useMode, level, image)
  }

  function retry() {
    const lastUser = [...latest.current].reverse().find((m) => m.role === 'user')
    if (!lastUser || loading || !canSend) return
    const level = lastUser.mode === 'hint' ? nextHint : Math.max(1, Math.min(3, hintsUsed)) as 1 | 2 | 3
    void run(latest.current, lastUser.mode ?? 'ask', level, sentImage?.id === lastUser.id ? sentImage.url : undefined)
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
            {tall && <><h2>What are you building?</h2></>}
            {!tall && <p className="max-w-sm text-text-2">
              {challenge ? 'Ask about this challenge, or request a hint. Hints go from a nudge to a partial example, never the full answer.' : 'Ask a question, paste an error, or pick a challenge to get hints tied to it.'}
            </p>}
            <div className="flex flex-wrap gap-2">
              {starters.map((s) => (
                <Button key={s.label} size="sm" disabled={!canSend} onClick={() => { setMode(s.mode); if (settings.demoMode) send(s.text, s.mode); else setText(s.text) }}>{s.label}</Button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => (
          <div key={m.id} className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
            <div className={cn('max-w-[92%] min-w-0 break-words rounded-card px-4 py-3 text-sm leading-6', m.role === 'user' ? 'bg-ink-raised text-text' : 'border border-ink-line bg-ink-deep text-text-2')}>
              {sentImage?.id === m.id && <img src={sentImage.url} alt="Sent attachment" className="mb-2 max-h-40 rounded-lg" />}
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
            <p className="mt-1 text-text-2">{error.code === 'rate_limited' && error.retryAfter
              ? `Too many requests. Try again in ${error.retryAfter} seconds or switch to demo mode.`
              : mentorFeedbackMessage(error.code)}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" disabled={!canSend} onClick={retry}><RotateCcw size={14} aria-hidden /> Retry</Button>
              {error.code === 'login_required' && <Link className="inline-flex min-h-9 items-center px-2 font-medium text-accent underline" to={challenge ? '/account?workspace=' + encodeURIComponent(challenge.id) : '/account'}>Sign in</Link>}
              {(error.code === 'login_required' || error.code === 'account_restricted' || error.code === 'not_configured' || error.code === 'unavailable' || error.code === 'daily_quota' || error.code === 'rate_limited') && (
                <Button size="sm" variant="primary" onClick={() => { updateSettings({ demoMode: true }); setError(null) }}>Switch to demo mode</Button>
              )}
            </div>
          </div>
        )}
      </div>

      <form
        className="mentor-form p-3"
        onSubmit={(e) => { e.preventDefault(); send(text, mode) }}
      >
        {!settings.demoMode && (
          <p id={`privacy-${chatKey}`} className="mb-2 text-center text-xs leading-4 text-text-2">
            Sending shares {image ? 'your image, ' : ''}recent chat and task details with AI. Voice audio stays on device.{' '}
            <a href="/privacy" className="underline" target="_blank" rel="noopener noreferrer">Privacy</a>
          </p>
        )}
        <div className="mentor-composer">
        {tall && <div className="flex items-center gap-2">
          <input hidden ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={e => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) void attach(file)
          }} />
          <button type="button" className="mentor-context" aria-label="Upload image" title="Upload image" disabled={processing || loading} onClick={() => fileInput.current?.click()}><ImagePlus size={18} /></button>
          {processing && <span role="status">Preparing image…</span>}
          {image && <><img className="size-12 rounded-lg object-cover" src={image} alt="Image preview" />
            <button type="button" aria-label="Remove image" className="mentor-context" onClick={() => setImage(undefined)}><X size={16} /></button>
            {settings.demoMode && <span className="text-xs">Switch off demo mode in Settings to send images.</span>}</>}
          {imageError && <span role="alert" className="text-xs">{imageError}</span>}
        </div>}
        <label htmlFor={`msg-${chatKey}`} className="sr-only">Message to the mentor</label>
        <textarea
          id={`msg-${chatKey}`} aria-describedby={settings.demoMode ? undefined : `privacy-${chatKey}`} value={text} maxLength={MAX_CHARS} rows={2} readOnly={voiceBusy}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(text, mode) } }}
          placeholder={mode === 'debug' ? 'Paste your error and the code around it…' : 'Ask the AI Mentor a question…'}
          className="mentor-input"
        />
        <div className="mentor-toolbar">
          <div className="mentor-tools">
            <label className="mentor-mode-control" title="Choose mentor mode">

              <select aria-label="Mentor mode" value={mode} onChange={e => setMode(e.target.value as Exclude<MentorMode, 'hint'>)}>
                {MODES.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
              <ChevronDown size={13} aria-hidden />
            </label>
            {children}
            {challenge && (
              <button type="button" className="mentor-icon-button" title={hintsUsed >= 3 ? 'All 3 hints used' : `Hint ${nextHint} of 3`} aria-label={hintsUsed >= 3 ? 'All 3 hints used' : `Hint ${nextHint} of 3`} disabled={loading || !canSend || hintsUsed >= 3} onClick={() => send(`Give me hint ${nextHint} of 3 for this challenge.`, 'hint')}>
                <Lightbulb size={19} aria-hidden /><span className="mentor-hint-count">{nextHint}/3</span>
              </button>
            )}
            {messages.length > 0 && <button type="button" className="mentor-icon-button" title="Clear conversation" aria-label="Clear" disabled={messages.length === 0} onClick={() => setConfirmClear(true)}>
              <Trash2 size={18} aria-hidden />
            </button>}
          </div>
          <div className="mentor-send-group">
            <VoiceTyping key={chatKey} draft={text} language={settings.mentorLanguage} onDraft={setText} onBusy={setVoiceBusy} disabled={loading || processing} />
            {text.length > MAX_CHARS - 300 && <span className="tabular font-mono text-xs text-text-3">{text.length}/{MAX_CHARS}</span>}
            {loading ? <button className="mentor-send" type="button" aria-label="Stop response" title="Stop response" onClick={stop}><Square size={16} fill="currentColor" aria-hidden /></button> : <button className="mentor-send" type="submit" aria-label="Send" title="Send" disabled={(!text.trim() && !image) || !canSend}>
              <ArrowUp size={21} strokeWidth={2.6} aria-hidden />
            </button>}
          </div>
        </div>
        </div>
      </form>

      <ConfirmDialog
        open={confirmClear} title="Clear this conversation?" confirmLabel="Clear" danger
        body="The messages are removed from this browser and the hint counter resets."
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => { stop(); setSentImage(undefined); setError(null); setChat(chatKey, []); setConfirmClear(false) }}
      />
    </div>
  )
}
