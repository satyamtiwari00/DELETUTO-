import {useState} from 'react'
import {CheckCircle2,Copy,RotateCcw,ArrowRight} from 'lucide-react'
import {Brand} from './Brand'
import {GalleryFrame} from './GalleryFrame'
import {galleryChallenge} from '../data/challenges'
import type {Proof} from '../lib/storage'
export function ProofCard({proof,onRestart,persistent}:{proof:Proof;onRestart:()=>void;persistent:boolean}){
 const [copyStatus,setCopyStatus]=useState('')
 const proofText=`DOLOOP by DELETUTO\n${galleryChallenge.title}\nBefore: fixed columns caused horizontal mobile overflow.\nAfter: ${proof.result.measurement.width}px layout inside 390px; no horizontal overflow.\nAttempts taken: ${proof.attempts}\nCriteria passed: 3/3\nMain improvement: Fixed mobile overflow\nDate completed: ${new Date(proof.completedAt).toLocaleDateString('en-IN')}\nPractice evidence, not certification.`
 async function copy(){try{await navigator.clipboard.writeText(proofText);setCopyStatus('Proof text copied.')}catch{setCopyStatus('Clipboard is unavailable. Select the proof text below to copy it.')} }
 return <section id="proof" className="proof-panel" aria-labelledby="proof-heading">
 <div className="proof-head"><Brand small/><span className="success-tag"><CheckCircle2 size={16}/> 3/3 passed</span></div>
 <p className="eyebrow">{persistent?"Saved practice proof":"Practice proof · not persisted"}</p><h3 id="proof-heading">{galleryChallenge.title}</h3>
 <div className="proof-visuals"><div><p className="preview-label">Before · overflow</p><GalleryFrame css={galleryChallenge.starterCode} title="Before proof gallery" compact height={322}/></div><div><p className="preview-label">After · fits</p><GalleryFrame css={proof.css} title="After proof gallery" compact height={322}/></div></div>
 <dl className="proof-metrics"><div><dt>Attempts taken</dt><dd>{proof.attempts}</dd></div><div><dt>Criteria passed</dt><dd>3/3</dd></div><div><dt>Date completed</dt><dd>{new Date(proof.completedAt).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</dd></div></dl>
 <div className="proof-improvement"><CheckCircle2 size={19}/><div><strong>Main improvement</strong><p>Fixed mobile overflow</p></div></div>
 <p className="small-note">Evidence of this practice attempt, {persistent?"saved in this browser.":"storage unavailable; copy the proof text to keep it."} It is not a certificate or a verified claim of authorship.</p>
 <div className="proof-actions"><button className="button primary" onClick={copy}><Copy size={16}/> Copy proof text</button><button className="button secondary" onClick={onRestart}><RotateCcw size={16}/> Try again</button><a className="text-link" href="#waitlist">Join waitlist for more challenges <ArrowRight size={15}/></a></div>
 <p role="status" className="small-note">{copyStatus}</p>{copyStatus.startsWith('Clipboard')&&<textarea readOnly value={proofText} aria-label="Proof text" className="proof-text"/>}
 </section>
}
