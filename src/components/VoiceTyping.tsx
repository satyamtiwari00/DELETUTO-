import { useEffect, useRef, useState } from 'react'
import { Loader2, Square, X } from 'lucide-react'
import { cn } from '../lib/utils'
import type { Language } from '../types'
import type { TinyAsr, VoiceLanguage } from '../services/mentor/tinyasr'
import { AiMicIcon, InlineGlyphMound } from './ui/glyph-mound-voice-input'

type Phase = 'idle' | 'loading' | 'permission' | 'recording' | 'finalizing' | 'error'
function voiceLanguage(language: Language): VoiceLanguage {
  if (language === 'en') return 'en'
  if (language === 'hi' || language === 'hinglish') return 'hi'
  const locales = navigator.languages?.length ? navigator.languages : [navigator.language]
  return locales.some(l => /^(hi|mr|ur)(-|$)|-IN$/i.test(l)) ? 'hi' : 'en'
}
export function VoiceTyping({ draft, language, onDraft, onBusy, disabled }: { draft: string; language: Language; onDraft: (s: string) => void; onBusy: (busy: boolean) => void; disabled?: boolean }) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [status, setStatus] = useState('')
  const [percent, setPercent] = useState(0)
  const level = useRef(0)
  const engine = useRef<TinyAsr | null>(null)
  const preparedContext = useRef<AudioContext | null>(null)
  const loadedLanguage = useRef<VoiceLanguage | null>(null)
  const epoch = useRef(0)
  const active = useRef(false)
  const onDraftRef = useRef(onDraft); onDraftRef.current = onDraft
  const busyRef = useRef(onBusy); busyRef.current = onBusy
  const lang = voiceLanguage(language)
  function dispose() {
    epoch.current++; active.current = false; level.current = 0
    void preparedContext.current?.close().catch(() => {}); preparedContext.current = null
    engine.current?.close(); engine.current = null; loadedLanguage.current = null
    busyRef.current(false)
  }
  useEffect(() => {
    function pageHide() { dispose(); setPhase('idle'); setStatus('') }
    function hidden() { if (document.hidden && active.current) { dispose(); setPhase('idle'); setStatus('Voice typing stopped.') } }
    window.addEventListener('pagehide', pageHide); document.addEventListener('visibilitychange', hidden)
    return () => { dispose(); window.removeEventListener('pagehide', pageHide); document.removeEventListener('visibilitychange', hidden) }
  }, [])
  useEffect(() => { if (engine.current && loadedLanguage.current !== lang) { dispose(); setPhase('idle'); setStatus('') } }, [lang])

  async function stop() {
    if (!active.current || !engine.current) return
    active.current = false; level.current = 0
    const id = epoch.current
    setPhase('finalizing'); setStatus('Transcribing…')
    try { await engine.current.stop(); if (epoch.current === id) { setPhase('idle'); setStatus('') } }
    catch { if (epoch.current === id) { dispose(); setPhase('error'); setStatus('Could not complete voice typing. Your draft is preserved.') } }
    finally { if (epoch.current === id) busyRef.current(false) }
  }
  function cancel() { dispose(); setPhase('idle'); setStatus('') }
  async function begin() {
    if (active.current || disabled) return
    if (!navigator.mediaDevices?.getUserMedia || !globalThis.AudioContext || !globalThis.AudioWorkletNode) { setPhase('error'); setStatus('Microphone unavailable. Try Chrome or Edge.'); return }
    if (engine.current && loadedLanguage.current !== lang) dispose()
    const id = ++epoch.current
    const base = draft.trimEnd()
    let context: AudioContext
    try {
      // Create/resume within the user's mic tap. No stream is opened before the model is ready.
      context = new AudioContext()
      preparedContext.current = context
      void context.resume().catch(() => {})
    } catch { setPhase('error'); setStatus('Audio could not start. Try another browser.'); return }
    active.current = true; busyRef.current(true); level.current = 0
    try {
      if (!engine.current) {
        setPhase('loading'); setPercent(0); setStatus('Preparing voice…')
        const { TinyAsr } = await import('../services/mentor/tinyasr')
        if (epoch.current !== id) return
        // The engine can be reused across recordings; callbacks must address the current session.
        const e = new TinyAsr(lang, message => { if (engine.current === e) { dispose(); setPhase('error'); setStatus(message) } }, () => { if (engine.current === e) void stop() })
        engine.current = e; loadedLanguage.current = lang
        await e.load((_message, p) => { if (epoch.current === id) setPercent(Math.floor(p)) })
      }
      if (epoch.current !== id || !engine.current) return
      setPhase('permission'); setStatus('Allow microphone…')
      // From here TinyASR owns the prepared context, including cancellation cleanup.
      preparedContext.current = null
      await engine.current.start(text => { if (epoch.current === id) onDraftRef.current((base + (base && text ? ' ' : '') + text).slice(0, 2000)) }, rms => { if (epoch.current === id) level.current = rms }, context)
      if (epoch.current === id) { setPhase('recording'); setStatus('Listening…') }
    } catch (error) {
      if (epoch.current !== id) return
      dispose(); setPhase('error')
      setStatus(error instanceof DOMException && error.name === 'NotAllowedError' ? 'Microphone blocked. Allow access in browser settings.' : error instanceof Error ? error.message : 'Voice typing unavailable. Try again.')
    }
  }
  const preparing = phase === 'loading' || phase === 'permission'
  const label = phase === 'recording' ? 'Stop dictation' : preparing ? 'Cancel voice typing' : phase === 'finalizing' ? 'Transcribing' : 'Voice typing'
  return <>
    {phase === 'recording' && <InlineGlyphMound level={level} />}
    {(phase === 'loading' || phase === 'permission' || phase === 'finalizing' || phase === 'error') && <span role={phase === 'error' ? 'alert' : 'status'} className={cn('max-w-[130px] text-right text-xs leading-tight text-text-2', phase === 'error' && 'text-red-400')}>{phase === 'loading' ? `Voice ${percent}%` : status}</span>}
    <button type="button" className={cn('mentor-icon-button shrink-0', phase === 'recording' && 'text-red-400')} aria-label={label} title={phase === 'idle' ? `Voice typing (${lang === 'hi' ? 'Hindi / Hinglish' : 'English'}). Audio stays on device.` : label}
      disabled={phase === 'finalizing' || (!!disabled && phase !== 'recording' && !preparing)}
      onClick={() => { if (phase === 'recording') void stop(); else if (preparing) cancel(); else void begin() }}>
      {phase === 'recording' ? <Square size={16} fill="currentColor" aria-hidden /> : preparing ? <X size={19} aria-hidden /> : phase === 'finalizing' ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <AiMicIcon size={21} />}
    </button>
    {/* Keep the immediate status available to screen readers without a separate card. */}
    {phase === 'recording' && <span role="status" className="sr-only">Listening; tap Stop dictation when finished.</span>}
  </>
}
