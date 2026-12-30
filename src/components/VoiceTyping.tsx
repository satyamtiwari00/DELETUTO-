import { useEffect, useRef, useState } from 'react'
import { Mic, X, Square, Loader2, ShieldCheck } from 'lucide-react'
import { cn } from '../lib/utils'
import type { TinyAsr, VoiceLanguage } from '../services/mentor/tinyasr'

type Phase = 'idle' | 'loading' | 'ready' | 'permission' | 'recording' | 'finalizing' | 'error'
export function VoiceTyping({ draft, onDraft, onBusy, disabled }: { draft: string; onDraft: (s: string) => void; onBusy: (busy: boolean) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false)
  const [lang, setLang] = useState<VoiceLanguage>('hi')
  const [phase, setPhase] = useState<Phase>('idle')
  const [status, setStatus] = useState('')
  const [percent, setPercent] = useState(0)
  const engine = useRef<TinyAsr | null>(null)
  const epoch = useRef(0)
  const active = useRef(false)
  const base = useRef('')
  const onDraftRef = useRef(onDraft); onDraftRef.current = onDraft
  const busyRef = useRef(onBusy); busyRef.current = onBusy
  const supported = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia
  const working = phase === 'loading' || phase === 'permission' || phase === 'recording' || phase === 'finalizing'
  function dispose() {
    epoch.current++; engine.current?.close(); engine.current = null; active.current = false; busyRef.current(false)
  }
  useEffect(() => {
    function pageHide() { dispose() }
    function hidden() { if (document.hidden && active.current) { dispose(); setPhase('idle'); setStatus('Recording stopped because the page was hidden.') } }
    window.addEventListener('pagehide', pageHide); document.addEventListener('visibilitychange', hidden)
    return () => { dispose(); window.removeEventListener('pagehide', pageHide); document.removeEventListener('visibilitychange', hidden) }
  }, [])
  async function stop() {
    if (!active.current || !engine.current) return
    active.current = false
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
    base.current = draft.trimEnd(); active.current = true; busyRef.current(true)
    setPhase('permission'); setStatus('Allow microphone access to start.')
    try {
      await engine.current.start(transcript => { if (id === epoch.current) onDraftRef.current((base.current + (base.current && transcript ? ' ' : '') + transcript).slice(0, 2000)) })
      if (id === epoch.current) { setPhase('recording'); setStatus('Listening locally… tap Stop when finished.') }
    } catch (error) { if (id === epoch.current) { active.current = false; busyRef.current(false); setPhase('ready'); setStatus(error instanceof DOMException && error.name === 'NotAllowedError' ? 'Microphone permission denied. Allow access in browser settings or type instead.' : 'Could not start the microphone. Try again or type instead.') } }
  }
  function closePanel() { dispose(); setOpen(false); setPhase('idle'); setStatus('') }
  if (!open) return <button type="button" className="mentor-icon-button" aria-label="Voice typing" title="Voice typing" disabled={disabled} onClick={() => setOpen(true)}><Mic size={19} aria-hidden /></button>
  return <div className="basis-full rounded-xl border border-ink-line bg-ink-deep p-3 text-sm" aria-label="Offline voice typing">
    <div className="flex items-center justify-between gap-2">
      <span className="flex items-center gap-2 font-semibold text-text"><Mic size={16} aria-hidden /> Voice typing</span>
      <button type="button" className="mentor-icon-button" aria-label="Close voice typing" onClick={closePanel}><X size={16} /></button>
    </div>
    <p className="mb-2 flex items-center gap-1 text-xs text-text-2"><ShieldCheck size={13} aria-hidden /> Audio stays on your device. Only the edited question is sent.</p>
    {!supported ? <p role="status" className="text-text-2">Microphone unavailable in this browser. Open DELETUTO in Chrome or Edge, or keep typing.</p> : <>
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="Voice language" className="rounded-lg border border-ink-line bg-ink-raised px-2 py-2 text-text" value={lang} disabled={working} onChange={e => { dispose(); setLang(e.target.value as VoiceLanguage); setPhase('idle'); setStatus('Load the selected language model.') }}>
          <option value="hi">Hindi / Hinglish</option><option value="en">English</option>
        </select>
        {(phase === 'idle' || phase === 'error') && <button className="rounded-lg bg-accent px-3 py-2 font-semibold text-black" type="button" disabled={disabled} onClick={() => void loadModel()}>Load voice model</button>}
        {phase === 'ready' && <button className="rounded-lg bg-accent px-3 py-2 font-semibold text-black" type="button" disabled={disabled} onClick={() => void record()}>Start speaking</button>}
        {phase === 'recording' && <button className="flex items-center gap-2 rounded-lg border border-red-400 px-3 py-2 text-red-400" type="button" onClick={() => void stop()}><Square size={14} fill="currentColor" /> Stop</button>}
        {(phase === 'loading' || phase === 'permission' || phase === 'finalizing') && <Loader2 size={18} className="animate-spin text-accent" aria-hidden />}
      </div>
      {phase === 'loading' && <progress className="mt-2 h-2 w-full accent-[var(--accent)]" max={100} value={percent} aria-label="Model download progress" />}
      <p role="status" aria-live="polite" className={cn("mt-2 text-xs text-text-2", phase === 'error' && 'text-red-400')}>{status || 'First use downloads about 34 MB. Each recording is limited to 60 seconds.'}</p>
    </>}
  </div>
}
