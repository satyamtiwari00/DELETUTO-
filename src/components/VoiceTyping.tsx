import { useEffect, useRef, useState } from 'react'
import { X, ShieldCheck } from 'lucide-react'
import { cn } from '../lib/utils'
import type { TinyAsr, VoiceLanguage } from '../services/mentor/tinyasr'
import GlyphMoundVoiceInput, { AiMicIcon } from './ui/glyph-mound-voice-input'

type Phase = 'idle' | 'loading' | 'ready' | 'permission' | 'recording' | 'finalizing' | 'error'
export function VoiceTyping({ draft, onDraft, onBusy, disabled }: { draft: string; onDraft: (s: string) => void; onBusy: (busy: boolean) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false)
  const [lang, setLang] = useState<VoiceLanguage>('hi')
  const [phase, setPhase] = useState<Phase>('idle')
  const [status, setStatus] = useState('')
  const [percent, setPercent] = useState(0)
  const [transcript, setTranscript] = useState('')
  const level = useRef(0)
  const engine = useRef<TinyAsr | null>(null)
  const epoch = useRef(0)
  const active = useRef(false)
  const base = useRef('')
  const onDraftRef = useRef(onDraft); onDraftRef.current = onDraft
  const busyRef = useRef(onBusy); busyRef.current = onBusy
  const supported = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia
  const working = phase === 'loading' || phase === 'permission' || phase === 'recording' || phase === 'finalizing'
  function dispose() {
    epoch.current++; engine.current?.close(); engine.current = null; active.current = false; level.current = 0; busyRef.current(false)
  }
  useEffect(() => {
    function pageHide() { dispose() }
    function hidden() { if (document.hidden && active.current) { dispose(); setPhase('idle'); setStatus('Recording stopped because the page was hidden.') } }
    window.addEventListener('pagehide', pageHide); document.addEventListener('visibilitychange', hidden)
    return () => { dispose(); window.removeEventListener('pagehide', pageHide); document.removeEventListener('visibilitychange', hidden) }
  }, [])
  async function stop() {
    if (!active.current || !engine.current) return
    active.current = false; level.current = 0
    const id = epoch.current
    setPhase('finalizing'); setStatus('Finalizing your transcript…')
    try { await engine.current.stop(); if (epoch.current === id) { setPhase('ready'); setStatus('Review and edit your question before sending.') } }
    catch { if (epoch.current === id) { dispose(); setPhase('error'); setStatus('Could not finish transcription. Your current draft is preserved.') } }
    finally { if (epoch.current === id) busyRef.current(false) }
  }
  async function loadModel() {
    dispose(); const id = epoch.current
    setPhase('loading'); setPercent(0); setStatus('Preparing offline voice typing…')
    try {
      const { TinyAsr } = await import('../services/mentor/tinyasr')
      if (id !== epoch.current) return
      const e = new TinyAsr(lang, message => { if (id === epoch.current) { dispose(); setPhase('error'); setStatus(message) } }, () => { void stop() })
      engine.current = e
      await e.load((message, p) => { if (id === epoch.current) { setStatus(message); setPercent(Math.floor(p)) } })
      if (id === epoch.current) { setPhase('ready'); setStatus('Model ready. Start speaking when you’re ready.') }
    } catch (error) { if (id === epoch.current) { dispose(); setPhase('error'); setStatus(error instanceof Error ? error.message : 'Could not load the voice model.') } }
  }
  async function record() {
    if (!engine.current || phase !== 'ready') return
    const id = epoch.current
    base.current = draft.trimEnd(); setTranscript(''); level.current = 0; active.current = true; busyRef.current(true)
    setPhase('permission'); setStatus('Allow microphone access to start.')
    try {
      await engine.current.start(text => { if (id === epoch.current) { setTranscript(text); onDraftRef.current((base.current + (base.current && text ? ' ' : '') + text).slice(0, 2000)) } }, rms => { if (id === epoch.current) level.current = rms })
      if (id === epoch.current) { setPhase('recording'); setStatus('Listening locally… tap Stop when finished.') }
    } catch (error) { if (id === epoch.current) { active.current = false; level.current = 0; busyRef.current(false); setPhase('ready'); setStatus(error instanceof DOMException && error.name === 'NotAllowedError' ? 'Microphone permission denied. Allow access in browser settings or type instead.' : 'Could not start the microphone. Try again or type instead.') } }
  }
  function closePanel() { dispose(); setOpen(false); setPhase('idle'); setStatus(''); setTranscript('') }
  if (!open) return <button type="button" className="mentor-icon-button" aria-label="Voice typing" title="Voice typing" disabled={disabled} onClick={() => setOpen(true)}><AiMicIcon size={20} /></button>
  return <div className="basis-full rounded-xl border border-ink-line bg-ink-deep p-3 text-sm" aria-label="Offline voice typing">
    <div className="flex items-center justify-between gap-2">
      <span className="flex items-center gap-2 font-semibold text-text"><AiMicIcon size={18} /> Voice typing</span>
      <button type="button" className="mentor-icon-button" aria-label="Close voice typing" onClick={closePanel}><X size={16} /></button>
    </div>
    <p className="mb-2 flex items-center gap-1 text-xs text-text-2"><ShieldCheck size={13} aria-hidden /> Audio stays on your device. Only the edited question is sent.</p>
    {!supported ? <p role="status" className="text-text-2">Microphone unavailable in this browser. Open DELETUTO in Chrome or Edge, or keep typing.</p> : <>
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="Voice language" className="rounded-lg border border-ink-line bg-ink-raised px-2 py-2 text-text" value={lang} disabled={working} onChange={e => { dispose(); setLang(e.target.value as VoiceLanguage); setPhase('idle'); setStatus('Load the selected language model.') }}>
          <option value="hi">Hindi / Hinglish</option><option value="en">English</option>
        </select>
      </div>
      <GlyphMoundVoiceInput phase={phase} transcript={transcript} level={level} disabled={!!disabled && phase !== 'recording'} onPress={() => { if (phase === 'idle' || phase === 'error') void loadModel(); else if (phase === 'ready') void record(); else if (phase === 'recording') void stop() }} className="mt-3" />
      {phase === 'loading' && <progress className="mt-2 h-2 w-full accent-[var(--accent)]" max={100} value={percent} aria-label="Model download progress" />}
      <p role="status" aria-live="polite" className={cn("mt-2 text-xs text-text-2", phase === 'error' && 'text-red-400')}>{status || 'First use downloads about 34 MB. Each recording is limited to 60 seconds.'}</p>
    </>}
  </div>
}
