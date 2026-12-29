import { useEffect, useMemo, useRef, useState } from 'react'
import { AudioLines, Mic, MicOff, Square, X, Send, Volume2, VolumeX, LockKeyhole, PanelLeftClose, PanelRightClose, MessageSquare, Box, Code2, FileCode2, Monitor } from 'lucide-react'
import { Link } from 'react-router-dom'
import { createPortal } from 'react-dom'
import type { Challenge, Language } from '../types'
import { challengeContext, postMentor } from '../services/mentor/serverProvider'
import { MentorError, mentorFeedbackMessage } from '../services/mentor'
import { toVoiceWav, transcribeVoice, type WorkspaceContext } from '../services/mentor/voice'
import { Markdown } from './Markdown'
import { LiveMentorOrb } from './LiveMentorOrb'
import { stitchPreview } from '../lib/StitchPractice'
import './LiveMentor.css'

type Turn = { role: 'user'|'assistant'; content: string }
type Phase = 'ready'|'permission'|'listening'|'transcribing'|'thinking'|'speaking'
const phrase: Record<Phase,string> = { ready:'Tap to talk', permission:'Waiting for microphone permission', listening:'Listening… tap to finish', transcribing:'Understanding your voice…', thinking:'Thinking about your project…', speaking:'Speaking… tap to interrupt' }

export function LiveMentorButton({challenge, workspace, language, disabled}: {challenge?: Challenge; workspace?: WorkspaceContext; language: Language; disabled?: boolean}) {
  const [open, setOpen] = useState(false)
  return <><button type="button" className="mentor-context lm-launch" disabled={disabled} onClick={() => setOpen(true)} aria-label="Open Live Mentor"><AudioLines size={19} aria-hidden/><span>Live</span></button>
    {open && createPortal(<LiveMentor challenge={challenge} workspace={workspace} language={language} onClose={()=>setOpen(false)}/>,document.body)}</>
}

function LiveMentor({challenge, workspace, language, onClose}: {challenge?: Challenge; workspace?: WorkspaceContext; language: Language; onClose:()=>void}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [active, setActive] = useState(false)
  const [phase, setPhase] = useState<Phase>('ready')
  const [turns, setTurns] = useState<Turn[]>([])
  const [text, setText] = useState('')
  const [error,setError] = useState('')
  const [login,setLogin] = useState(false)
  const [wait,setWait] = useState(0)
  const [seconds,setSeconds] = useState(0)
  const [muted,setMuted] = useState(false)
  const [workspaceOpen,setWorkspaceOpen] = useState(true)
  const [transcriptOpen,setTranscriptOpen] = useState(true)
  const [mobilePanel,setMobilePanel] = useState<'workspace'|'voice'|'transcript'>('voice')
  const [file,setFile] = useState<'html'|'css'|'preview'>('html')
  const audioContext=useRef<AudioContext|null>(null)
  const analyser=useRef<AnalyserNode|null>(null)
  const mutedRef=useRef(false)
  const transcriptRef=useRef<HTMLDivElement>(null)
  const preview=useMemo(()=>workspace && file==='preview' ? stitchPreview(workspace) : '',[workspace,file])
  useEffect(()=>{ if(transcriptRef.current)transcriptRef.current.scrollTop=transcriptRef.current.scrollHeight },[turns,transcriptOpen,mobilePanel])
  const controller = useRef<AbortController|null>(null)
  const recorder = useRef<MediaRecorder|null>(null)
  const stream = useRef<MediaStream|null>(null)
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null)
  const alive=useRef(true)
  const currentScope=useRef(workspace)
  currentScope.current=workspace
  const phaseRef=useRef<Phase>('ready')
  function change(next:Phase){phaseRef.current=next;setPhase(next)}
  function release(){
    if(timer.current) clearTimeout(timer.current); timer.current=null
    stream.current?.getTracks().forEach(t=>t.stop()); stream.current=null
    analyser.current=null
    if(audioContext.current){void audioContext.current.close().catch(()=>{});audioContext.current=null}
  }
  function toggleMute(){
    mutedRef.current=!mutedRef.current;setMuted(mutedRef.current)
    if(mutedRef.current && phaseRef.current==='speaking'){window.speechSynthesis?.cancel();change('ready')}
  }
  function togglePanel(panel:'workspace'|'transcript'){
    if(window.matchMedia('(max-width:900px)').matches){setMobilePanel(current=>current===panel?'voice':panel);return}
    if(panel==='workspace')setWorkspaceOpen(v=>!v);else setTranscriptOpen(v=>!v)
  }
  function stop(){
    controller.current?.abort(); controller.current=null
    if(recorder.current){recorder.current.onstop=null;if(recorder.current.state!=='inactive') recorder.current.stop()}
    recorder.current=null; release(); if('speechSynthesis' in window) window.speechSynthesis.cancel()
    if(alive.current) change('ready')
  }
  useEffect(()=>{
    alive.current=true; dialog.current?.showModal()
    const onHidden=()=>{if(document.hidden)stop()}
    document.addEventListener('visibilitychange',onHidden)
    return ()=>{alive.current=false;stop();document.removeEventListener('visibilitychange',onHidden)}
  },[])
  useEffect(()=>{
    if(wait<=0)return
    const id=setTimeout(()=>setWait(w=>Math.max(0,w-1)),1000)
    return ()=>clearTimeout(id)
  },[wait])
  useEffect(()=>{
    if(phase!=='listening')return
    setSeconds(0);const id=setInterval(()=>setSeconds(s=>s+1),1000)
    return ()=>clearInterval(id)
  },[phase])
  function report(e:unknown){
    if(e instanceof MentorError){
      setError(e.code==='rate_limited' ? 'Too many requests. Please wait before trying again.' : mentorFeedbackMessage(e.code))
      setWait(Math.min(86400,e.retryAfter??0));setLogin(e.code==='login_required')
    }else setError('Voice is unavailable. You can type instead or try again.')
  }
  function speak(reply:string, run:AbortController){
    if(mutedRef.current||!('speechSynthesis' in window)){change('ready');return}
    const synth=window.speechSynthesis
    const lang=language==='hi'||language==='hinglish'||/[\u0900-\u097f]/.test(reply)?'hi-IN':'en-IN'
    const local=synth.getVoices().filter(v=>v.localService)
    const voice=local.find(v=>v.lang===lang)??local.find(v=>v.lang.startsWith(lang.slice(0,2)))
    if(!voice){setError('No matching on-device speech voice is available. Read the reply below.');change('ready');return}
    const utterance=new SpeechSynthesisUtterance(reply.replace(/[`#*_]/g,' '));utterance.voice=voice;utterance.lang=voice.lang;utterance.rate=1
    utterance.onend=utterance.onerror=()=>{if(alive.current && controller.current===run)change('ready')}
    change('speaking');synth.speak(utterance)
  }
  async function answer(question:string, run:AbortController){
    const clean=question.trim().slice(0,2000)
    if(!clean||run.signal.aborted||controller.current!==run)return
    const history:Turn[]=[...turns.slice(-3),{role:'user',content:clean}]
    setTurns(previous=>[...previous,{role:'user',content:clean}].slice(-12) as Turn[]);setText('');change('thinking')
    const r=await postMentor({voice:true,mode:'guide',language,hintLevel:2,messages:history,challenge:challenge?challengeContext(challenge):undefined,workspace:currentScope.current},run.signal)
    if(run.signal.aborted||!alive.current||controller.current!==run)return
    setTurns(previous=>[...previous,{role:'assistant',content:r.reply}].slice(-12) as Turn[]);speak(r.reply,run)
  }
  async function sendText(){
    if(!active||phaseRef.current!=='ready'||!text.trim()||wait)return
    const run=new AbortController();controller.current=run;setError('');setLogin(false)
    try{await answer(text,run)}catch(e){if(!run.signal.aborted){report(e);change('ready')}}
  }
  async function talk(){
    if(phaseRef.current==='listening'){if(recorder.current?.state==='recording')recorder.current.stop();return}
    if(phaseRef.current==='speaking'){stop();return}
    if(!active||phaseRef.current!=='ready'||wait)return
    setError('');setLogin(false)
    if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined'){setError('Microphone recording unavailable in this browser. Type your question instead.');return}
    const run=new AbortController();controller.current=run;change('permission')
    try{
      const mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,channelCount:1},video:false})
      if(run.signal.aborted||!alive.current||controller.current!==run){mic.getTracks().forEach(t=>t.stop());return}
      stream.current=mic
      // Local audio-level visualisation only; no speaker loopback or extra transmission.
      try {
        const audio=new AudioContext()
        audioContext.current=audio
        const node=audio.createAnalyser();node.fftSize=256
        audio.createMediaStreamSource(mic).connect(node)
        analyser.current=node
        void audio.resume().catch(()=>{})
      } catch { /* recording remains available without the visualiser */ }
      const rec=new MediaRecorder(mic);recorder.current=rec;const chunks:Blob[]=[]
      rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
      rec.onerror=()=>{stop();setError('Microphone recording failed. Try again.')}
      rec.onstop=async ()=>{
        release();recorder.current=null
        if(run.signal.aborted||!alive.current)return
        change('transcribing')
        try{
          const wav=await toVoiceWav(new Blob(chunks,{type:rec.mimeType}))
          if(run.signal.aborted)return
          const recognized=await transcribeVoice(wav,run.signal)
          if(run.signal.aborted)return
          await answer(recognized,run)
        }catch(e){if(!run.signal.aborted){report(e);change('ready')}}
      }
      rec.start();change('listening');timer.current=setTimeout(()=>{if(rec.state==='recording')rec.stop()},15000)
    }catch(e){release();if(!run.signal.aborted){report(e);change('ready')}}
  }
  const contextName=workspace?.title||challenge?.title||'General mentoring'
  const code=workspace && file!=='preview' ? workspace[file] : ''
  const latestReply=[...turns].reverse().find(t=>t.role==='assistant')
  const busy=!['ready','listening','speaking'].includes(phase)
  return <dialog ref={dialog} className="lm-dialog" onClick={e=>e.stopPropagation()} onCancel={e=>{e.preventDefault();onClose()}} aria-label="Live AI Mentor">
    <div className="lm-shell">
      <header className="lm-header"><div className="lm-brand"><span className="lm-logo">DELETUTO</span><span className="lm-divider"/><h2>Live Mentor</h2><span className="lm-badge"><i/>{workspace?'Workspace connected':'Mentor ready'}</span></div><button type="button" className="lm-exit" aria-label="Close Live Mentor" onClick={onClose}><X size={17}/> <span>Exit</span></button></header>
      {!active ? <main className="lm-consent"><div className="lm-consent-scope"><LockKeyhole size={16}/> <strong>DELETUTO workspace only</strong><span>FIXED</span></div><LiveMentorOrb phase="ready" analyser={analyser}/><h3>Your project. Your voice.</h3><p className="lm-context-title">{contextName}</p><p>Start a voice session to ask for hints. Each spoken question sends up to 15 seconds of microphone audio to Cloudflare for transcription, plus your current DELETUTO code and checks for AI guidance. No camera, other tabs or screen recording. Voice replies use an on-device voice when available. Don't include secrets or personal details.</p><button type="button" className="lm-primary" onClick={()=>{setActive(true);if('speechSynthesis' in window)window.speechSynthesis.getVoices()}}>Start session</button><a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy</a></main>:
      <>
        <nav className="lm-mobile-tabs" aria-label="Live Mentor panels">{(['workspace','voice','transcript'] as const).map(panel=><button type="button" key={panel} aria-pressed={mobilePanel===panel} onClick={()=>setMobilePanel(panel)}>{panel==='voice'?'Live':panel==='workspace'?'Workspace':'Transcript'}</button>)}</nav>
        <main className={'lm-grid'+(!workspaceOpen?' lm-left-hidden':'')+(!transcriptOpen?' lm-right-hidden':'')} data-mobile={mobilePanel}>
          <section className="lm-panel lm-workspace" aria-label="Workspace context">
            <header className="lm-panel-heading"><h3>Workspace</h3><button type="button" className="lm-small" aria-label="Collapse workspace" onClick={()=>togglePanel('workspace')}><PanelLeftClose size={17}/></button></header>
            <div className="lm-workspace-meta"><strong>{contextName}</strong><small>{workspace?'Read-only context · current snapshot':challenge?'Challenge context only':'No code context attached'}</small></div>
            {workspace&&(workspace.html||workspace.css)?<>
              <div className="lm-file-tabs" aria-label="Workspace files">{(['html','css','preview']as const).map(ext=><button type="button" aria-pressed={file===ext} key={ext} onClick={()=>setFile(ext)}>{ext==='html'?<Code2 size={14}/>:ext==='css'?<FileCode2 size={14}/>:<Monitor size={14}/>}<span>{ext==='html'?'index.html':ext==='css'?'styles.css':'Preview'}</span></button>)}</div>
              {file==='preview'?<div className="lm-project-preview"><iframe title="Local workspace HTML and CSS preview" sandbox="" referrerPolicy="no-referrer" srcDoc={preview}/><small>Local HTML/CSS preview · scripts and network blocked.</small></div>:<div className="lm-code-body"><div className="lm-code-context"><span className="lm-code-label">Context</span>{code.split('\n').map((line,index)=><div className="lm-code-row" key={index}><span className="lm-line-num">{index+1}</span><code>{highlightLine(line,file)}</code></div>)}</div>{!code&&<p className="lm-empty">This file is empty.</p>}<small className="lm-bounded">Only up to 2,400 characters per file are included in the context.</small></div>}
            </>:<div className="lm-empty"><Box size={28}/><p>{workspace?'No HTML or CSS has been added yet.':'Open Live Mentor from a project workspace to include your code and checks.'}</p></div>}
            <div className="lm-checks"><span>Current checks</span>{workspace?.checks.length?<ul>{workspace.checks.map((check,i)=><li key={i} className={/^(Passed|Found):/.test(check)?'lm-pass':'lm-needs-work'}>{check}</li>)}</ul>:<small>No verified checks attached.</small>}</div>
          </section>
          <section className="lm-center" aria-label="Voice mentor">
            <div className="lm-scope"><LockKeyhole size={14}/><span>DELETUTO workspace only</span><i>·</i><span>Fixed context</span></div>
            <div className="lm-orbzone"><LiveMentorOrb phase={phase} analyser={analyser}/><p className="lm-phase" role="status">{phrase[phase]}{phase==='listening'&&' '+Math.min(seconds,15)+'s / 15s'}</p><p className="lm-phase-caption">{phase==='ready'?'Ask a question about your current attempt.':phase==='listening'?'Your mic is active for this turn only.':phase==='speaking'?'Mentor is guiding you.':phase==='thinking'?'Reviewing the context for a focused hint.':'Please wait a moment.'}</p></div>
            {latestReply&&<div className="lm-mobile-reply" aria-live="polite"><span>Live Mentor</span><Markdown text={latestReply.content}/></div>}
            {error&&<div className="lm-error" role="alert">{error}{wait>0&&' Try again in '+wait+' seconds.'}{login&&<Link to="/account" onClick={onClose}> Sign in</Link>}</div>}
            <footer className="lm-footer">
              <form onSubmit={e=>{e.preventDefault();e.stopPropagation();void sendText()}}><input aria-label="Type a question" maxLength={2000} value={text} onChange={e=>setText(e.target.value)} placeholder="Type a message instead…" disabled={phase!=='ready'||!!wait}/><button type="submit" className="lm-send" aria-label="Send typed question" disabled={!text.trim()||phase!=='ready'||!!wait}><Send size={18}/></button></form>
              <div className="lm-controls" role="toolbar" aria-label="Session controls">
                <button type="button" className="lm-dock-mic" aria-pressed={phase==='listening'} aria-label={phase==='listening'?'Finish speaking':phase==='speaking'?'Interrupt reply':'Start microphone'} title={phase==='listening'?'Finish speaking':phase==='speaking'?'Interrupt reply':'Start microphone'} disabled={busy||!!wait} onClick={()=>void talk()}>{phase==='listening'?<MicOff size={21}/>:phase==='speaking'?<Volume2 size={21}/>:<Mic size={21}/>}</button>
                <button type="button" aria-pressed={muted} aria-label={muted?'Unmute spoken replies':'Mute spoken replies'} title={muted?'Unmute spoken replies':'Mute spoken replies'} onClick={toggleMute}>{muted?<VolumeX size={21}/>:<Volume2 size={21}/>}</button>
                <span className="lm-dock-separator"/>
                <button type="button" aria-label="Toggle transcript" title="Transcript" aria-pressed={transcriptOpen} onClick={()=>togglePanel('transcript')}><MessageSquare size={20}/></button>
                <button type="button" aria-label="Toggle workspace" title="Workspace" aria-pressed={workspaceOpen} onClick={()=>togglePanel('workspace')}><Box size={21}/></button>
                {busy&&<button type="button" aria-label="Stop current turn" title="Stop current turn" onClick={stop}><Square size={18}/></button>}
                <span className="lm-dock-separator"/><button type="button" className="lm-end" aria-label="End" onClick={onClose}>End session</button>
              </div>
              <small>Only your DELETUTO workspace is shared.</small><small className="lm-quota">Mic opens only when tapped · shared daily and per-minute limits apply.</small>
            </footer>
          </section>
          <section className="lm-panel lm-transcript-panel" aria-label="Transcript"><header className="lm-panel-heading"><h3>Transcript</h3><button type="button" className="lm-small" aria-label="Collapse transcript" onClick={()=>togglePanel('transcript')}><PanelRightClose size={17}/></button></header>
            <div className="lm-transcript-log" role="log" aria-live="polite" ref={transcriptRef}>{turns.length?turns.map((t,i)=><article className={'lm-turn lm-turn-'+t.role} key={i}><i aria-hidden/><div><span>{t.role==='user'?'Learner':'Live Mentor'}</span><Markdown text={t.content}/></div></article>):<div className="lm-empty"><MessageSquare size={27}/><p>Your conversation will appear here as you talk or type.</p></div>}</div>
            <div className="lm-transcript-footer"><span>Current session only</span><span>{turns.filter(t=>t.role==='user').length} {turns.filter(t=>t.role==='user').length===1?'turn':'turns'}</span></div>
          </section>
        </main>
      </>}
    </div>
  </dialog>
}

/** Highlight source tokens as React text, never inject learner HTML in the code panel. */
function highlightLine(line:string,file:'html'|'css'|'preview'){
  const regex=file==='html'?/(<\/?[\w-]+|\/?>|[\w-]+(?==)|"[^"]*"|'[^']*'|<!--.*?-->)/g:/(\/\*.*?\*\/|#[\da-fA-F]+\b|\.[\w-]+|[\w-]+(?=\s*:)|\b\d+(?:px|%|rem|em)?\b|[{};:]|\b(?:flex|block|grid|auto|center|none)\b)/g
  return line.split(regex).map((part,i)=>i%2?<span className={part.startsWith('/*')||part.startsWith('<!--')?'lm-token-comment':part.startsWith('<')||part.startsWith('.')?'lm-token-keyword':/^"|'|^#|^\d/.test(part)?'lm-token-value':'lm-token-attribute'} key={i}>{part}</span>:part)
}
