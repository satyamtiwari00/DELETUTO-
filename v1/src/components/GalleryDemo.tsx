import {useEffect,useRef,useState} from 'react'
import {ArrowRight,CheckCircle2,Circle, CircleAlert,Lightbulb,RotateCcw,Code2,Smartphone,ChevronRight} from 'lucide-react'
import {galleryChallenge} from '../data/challenges'
import {gradeGallery, type Measurement} from '../lib/checkGallery'
import {freshState, loadState, saveState,type State,type Proof} from '../lib/storage'
import {GalleryFrame,type FrameHandle} from './GalleryFrame'
import {ProofCard} from './ProofCard'
export function GalleryDemo(){
 const [state,setState]=useState<State>(loadState)
 const [metrics,setMetrics]=useState<Measurement>()
 const [storageWarning,setStorageWarning]=useState(false)
 const [status,setStatus]=useState('')
 const frame=useRef<FrameHandle>(null)
 const editor=useRef<HTMLTextAreaElement>(null)
 const feedbackRef=useRef<HTMLDivElement>(null)
 const saved=state.attempts[state.attempts.length-1]
 const currentCheck=saved?.css===state.css?saved.result:undefined
 useEffect(()=>{setStorageWarning(!saveState(state))},[state])
 const revise=(value:string)=>setState(s=>({...s,css:value.slice(0,20000)}))
 function check(){
  const m=frame.current?.measure()
  if(!m){setStatus('Preview is still loading. Try checking again in a moment.');return}
  const result=gradeGallery(m);setMetrics(m);setStatus('')
  requestAnimationFrame(()=>{const target=feedbackRef.current;if(target&&target.getBoundingClientRect().bottom>window.innerHeight)target.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'nearest'})})
  setState(s=>({...s,attemptCount:s.attemptCount+1,attempts:[...s.attempts,{css:s.css,result,at:new Date().toISOString()}].slice(-50)}))
 }
 function save(){
  const m=frame.current?.measure()
  if(!m||!currentCheck?.passed||!gradeGallery(m).passed){setStatus('Check your latest CSS before saving proof.');return}
  const proof:Proof={id:new Date().toISOString(),css:state.css,attempts:state.attemptCount,result:gradeGallery(m),completedAt:new Date().toISOString()}
  setState(s=>({...s,activeProof:proof,proofs:[...s.proofs,proof].slice(-10)}));setStatus('Proof created. You can copy the text below to keep it.')
  requestAnimationFrame(()=>document.getElementById('proof')?.scrollIntoView({behavior:'smooth',block:'start'}))
 }
 function restart(){if(!window.confirm('Start a new attempt? Your previously saved proof will be kept in this browser, but the current CSS draft and attempt counter will reset.'))return;setState(s=>({...freshState(),proofs:s.proofs}));setStatus('New attempt started.');editor.current?.focus()}
 const liveGrade=metrics?gradeGallery(metrics):undefined
 return <section id="demo" className="section demo-section" aria-labelledby="demo-heading">
 <div className="section-kicker"><span className="step-index">01</span><span>TRY IT YOURSELF</span><span className="muted-dot"/> <span>CSS • 2 MIN</span></div>
 <div className="section-title"><div><h2 id="demo-heading">{galleryChallenge.title}</h2><p>{galleryChallenge.brief}</p></div><span className="pill">Beginner · Web development</span></div>
 <div className="demo-shell">
 <div className="workspace-toolbar"><div className="workspace-label"><span className="dot"/> Challenge workspace</div><span>Attempt count: <strong data-testid="attempt-count">{state.attemptCount}</strong></span></div>
 <div className="workspace-main">
 <div className="preview-pane"><div className="pane-heading"><Smartphone size={17}/> Live phone preview <span>390px viewport</span></div>
 <div className="phone-wrap"><div className="phone"><div className="phone-notch"/><GalleryFrame ref={frame} css={state.css} title="Live 390 pixel photo gallery" onMeasure={setMetrics}/><div className="phone-home"/></div></div>
 <div className={`measurement ${metrics&&liveGrade?.checks[1].passed?'measurement-ok':''}`}><span>{metrics?liveGrade?.checks[1].passed?'No horizontal overflow':`Horizontal overflow: ${metrics.horizontalOverflow}px`:'Preview loading'}</span><b>{metrics?`${metrics.width}px / 390px`:'—'}</b></div>
 <p className="small-note">Real browser layout, scaled to fit your screen. Photo credit: NASA / JSC.</p>
 </div>
 <div className="editor-pane"><div className="pane-heading"><Code2 size={17}/> Editable CSS <span>gallery.css</span></div>
 <label htmlFor="css" className="sr-only">Gallery CSS</label><textarea ref={editor} id="css" data-testid="css-editor" spellCheck={false} autoCapitalize="off" autoCorrect="off" rows={8} value={state.css} onChange={e=>revise(e.target.value)} maxLength={20000} aria-describedby="editor-help"/>
 <p id="editor-help" className="small-note">Change the column widths. Your preview updates as you type.</p>
 <div className="editor-actions"><button className="button primary" onClick={check} disabled={!metrics}>Check my work <ArrowRight size={17}/></button><button className="button secondary" onClick={()=>{revise(galleryChallenge.starterCode);editor.current?.focus()}} title="Restore starter CSS without resetting attempts"><RotateCcw size={15}/> Reset CSS</button></div>
 <div className="hint-box"><div className="hint-title"><Lightbulb size={18}/><strong>Stuck?</strong><button onClick={()=>setState(s=>({...s,hintIndex:Math.min(2,s.hintIndex+1)}))} disabled={state.hintIndex>=2} className="hint-button">{state.hintIndex<0?'Show a hint':state.hintIndex>=2?'All hints shown':'Next hint'} <ChevronRight size={15}/></button></div>{state.hintIndex>=0&&<p data-testid="hint" aria-live="polite">Hint {state.hintIndex+1}/3: {galleryChallenge.hints[state.hintIndex]}</p>}</div>
 </div>
 </div>
 <div className="checks-pane"><div className="checks-header"><div><span className="eyebrow">DETERMINISTIC CHECKS</span><h3>Check the three criteria</h3></div><span className="pill">{currentCheck?currentCheck.checks.filter(x=>x.passed).length+'/3 checked':'Not checked yet'}</span></div>
 <div className="criteria-grid">{galleryChallenge.criteria.map((c,i)=>{const result=currentCheck?.checks[i];return <div className={`criterion ${result?.passed?'passed':result?'failed':''}`} key={c.id}>{result?result.passed?<CheckCircle2 size={21}/>:<CircleAlert size={21}/>:<Circle size={21}/>}<div><strong>{c.label}</strong><p>{result?.detail||'Check your work to get a result.'}</p></div></div>})}</div>
 <div ref={feedbackRef} className={`feedback ${currentCheck?.passed?'feedback-pass':''}`} role="status" aria-live="polite">{currentCheck?<><strong>{currentCheck.passed?'All three checks passed':'Needs revision'}</strong><p>{currentCheck.message}</p>{currentCheck.passed?<button data-testid="save-proof" className="button primary" onClick={save}>Save proof <ArrowRight size={17}/></button>:<div className="feedback-actions"><p className="small-note">Revise your CSS, then check again. Your first attempt is kept locally.</p><button className="button secondary" onClick={()=>{editor.current?.focus();editor.current?.scrollIntoView({block:"center",behavior:"auto"})}}>Revise CSS</button></div>}</>:<p>{saved?'CSS changed. Check this revision to verify it.':'Run the check with the starter CSS to see exactly what needs fixing.'}</p>}</div>
 <p role="status" className="small-note">{status}</p>{storageWarning&&<p className="warning-note">Browser storage is unavailable. Your demo works, but progress won't persist after closing this page.</p>}
 </div>
 </div>
 {state.activeProof&&<ProofCard proof={state.activeProof} onRestart={restart} persistent={!storageWarning}/>}
 </section>
}
