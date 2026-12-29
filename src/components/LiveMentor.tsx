import { useEffect, useRef, useState } from 'react'
import { AudioLines, Mic, MicOff, Square, X, Send, Volume2, LockKeyhole } from 'lucide-react'
import { Link } from 'react-router-dom'
import { createPortal } from 'react-dom'
import type { Challenge, Language } from '../types'
import { challengeContext, postMentor } from '../services/mentor/serverProvider'
import { MentorError, mentorFeedbackMessage } from '../services/mentor'
import { toVoiceWav, transcribeVoice, type WorkspaceContext } from '../services/mentor/voice'
import { Markdown } from './Markdown'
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
  const controller = useRef<AbortController|null>(null)
  const recorder = useRef<MediaRecorder|null>(null)
  const stream = useRef<MediaStream|null>(null)
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null)
  const alive=useRef(true)
  const currentScope=useRef(workspace)
  currentScope.current=workspace
  const phaseRef=useRef<Phase>('ready')
  function change(next:Phase){phaseRef.current=next;setPhase(next)}
  function release(){ if(timer.current) clearTimeout(timer.current); timer.current=null; stream.current?.getTracks().forEach(t=>t.stop()); stream.current=null }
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
    if(!('speechSynthesis' in window)){change('ready');return}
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
    setTurns(history);setText('');change('thinking')
    const r=await postMentor({voice:true,mode:'guide',language,hintLevel:2,messages:history,challenge:challenge?challengeContext(challenge):undefined,workspace:currentScope.current},run.signal)
    if(run.signal.aborted||!alive.current||controller.current!==run)return
    setTurns([...history,{role:'assistant',content:r.reply}]);speak(r.reply,run)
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
  return <dialog ref={dialog} className="lm-dialog" onClick={e=>e.stopPropagation()} onCancel={e=>{e.preventDefault();onClose()}} aria-label="Live AI Mentor">
    <div className="lm-shell">
      <header className="lm-header"><div><div className="lm-kicker"><span className="lm-dot"/> DELETUTO / LIVE MENTOR</div><h2>Talk it through.</h2></div><button type="button" className="lm-icon" aria-label="Close Live Mentor" onClick={onClose}><X/></button></header>
      <div className="lm-scope"><LockKeyhole size={16}/><div><strong>DELETUTO workspace only</strong><small>{contextName} · {workspace?'Current code and check results':'No code context'}</small></div><span>FIXED</span></div>
      {!active?<div className="lm-consent"><div className="lm-orb" aria-hidden><AudioLines size={54}/></div><h3>Your project. Your voice.</h3><p>Start a voice session to ask for hints. Each spoken question sends up to 15 seconds of microphone audio to Cloudflare for transcription, plus your current DELETUTO code and checks for AI guidance. No camera, other tabs or screen recording. Voice replies use an on-device voice when available. Don't include secrets or personal details.</p><button className="lm-primary" onClick={()=>{setActive(true);if('speechSynthesis' in window)window.speechSynthesis.getVoices()}}>Start session</button><a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy</a></div>:
      <><main className="lm-body"><div className={'lm-orb lm-'+phase} aria-hidden><AudioLines size={54}/></div><p role="status" className="lm-phase">{phrase[phase]} {phase==='listening'&& ` ${Math.min(seconds,15)}s / 15s`}</p>
        <div className="lm-transcript" role="log" aria-live="polite">{turns.slice(-2).map((t,i)=><div className={'lm-turn lm-turn-'+t.role} key={i}><span>{t.role==='user'?'You':'Mentor'}</span><Markdown text={t.content}/></div>)}</div>
        {error&&<div className="lm-error" role="alert">{error}{wait>0&&' Try again in '+wait+' seconds.'}{login&&<Link to="/account" onClick={onClose}> Sign in</Link>}</div>}
      </main><footer className="lm-footer"><form onSubmit={e=>{e.preventDefault();e.stopPropagation();void sendText()}}><input aria-label="Type a question" maxLength={2000} value={text} onChange={e=>setText(e.target.value)} placeholder="Or type a question…" disabled={phase!=='ready'||!!wait}/><button type="submit" className="lm-icon" aria-label="Send typed question" disabled={!text.trim()||phase!=='ready'||!!wait}><Send size={19}/></button></form><div className="lm-controls"><button type="button" className="lm-icon" onClick={stop} disabled={phase==='ready'} aria-label="Stop current turn"><Square size={20}/></button><button type="button" className={'lm-mic '+(phase==='listening'?'lm-mic-on':'')} aria-label={phase==='listening'?'Finish speaking':phase==='speaking'?'Interrupt reply':'Start microphone'} disabled={(!['ready','listening','speaking'].includes(phase))||!!wait} onClick={()=>void talk()}>{phase==='listening'?<MicOff/>:phase==='speaking'?<Volume2/>:<Mic/>}</button><button type="button" className="lm-end" onClick={onClose}>End</button></div><small>Microphone opens only when you tap. Shared daily and per-minute limits apply.</small></footer></>}
    </div>
  </dialog>
}
