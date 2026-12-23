import {galleryChallenge} from '../data/challenges'
import type {CheckResult} from './checkGallery'
export const STORAGE_KEY='doloop:v1:gallery:1'
export const WAITLIST_KEY='doloop:v1:waitlist:1'
export type Attempt={css:string;result:CheckResult;at:string}
export type Proof={id:string;css:string;attempts:number;result:CheckResult;completedAt:string}
export type State={css:string;attempts:Attempt[];attemptCount:number;hintIndex:number;activeProof:Proof|null;proofs:Proof[]}
export function freshState():State{return {css:galleryChallenge.starterCode,attempts:[],attemptCount:0,hintIndex:-1,activeProof:null,proofs:[]}}
const validResult=(r:unknown):r is CheckResult=>{
 if(!r||typeof r!=='object')return false
 const x=r as CheckResult;return typeof x.passed==='boolean'&&typeof x.message==='string'&&Array.isArray(x.checks)&&x.checks.length===3&&x.checks.every(c=>c&&typeof c.label==='string'&&typeof c.detail==='string'&&typeof c.passed==='boolean')&&x.measurement&&['width','viewport','horizontalOverflow','gap','visibleCards'].every(k=>Number.isFinite(x.measurement[k as keyof typeof x.measurement]))
}
const validProof=(p:unknown):p is Proof=>{const x=p as Proof;return !!x&&typeof x.id==='string'&&typeof x.css==='string'&&typeof x.completedAt==='string'&&Number.isInteger(x.attempts)&&validResult(x.result)&&x.result.passed}
export function loadState():State{
 try{
  const raw=localStorage.getItem(STORAGE_KEY);if(!raw)return freshState()
  const x=JSON.parse(raw) as Partial<State>
  const attempts=Array.isArray(x.attempts)?x.attempts.filter(a=>a&&typeof a.css==='string'&&typeof a.at==='string'&&validResult(a.result)).slice(-50):[]
  return {css:typeof x.css==='string'?x.css.slice(0,20000):galleryChallenge.starterCode,attempts,attemptCount:Number.isInteger(x.attemptCount)&&Number(x.attemptCount)>=attempts.length?Number(x.attemptCount):attempts.length,hintIndex:Number.isInteger(x.hintIndex)?Math.min(2,Math.max(-1,Number(x.hintIndex))):-1,activeProof:validProof(x.activeProof)?x.activeProof:null,proofs:Array.isArray(x.proofs)?x.proofs.filter(validProof).slice(-10):[]}
 }catch{return freshState()}
}
export function saveState(state:State){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));return true}catch{return false}}
export const validEmail=(s:string)=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim())&&s.trim().length<=254
export function readWaitlist(){try{return localStorage.getItem(WAITLIST_KEY)||''}catch{return ''}}
export function saveWaitlist(email:string){if(!validEmail(email))return false;try{localStorage.setItem(WAITLIST_KEY,email.trim());return true}catch{return false}}
// Real production waitlist endpoint can replace saveWaitlist with an explicit consent-based POST.
// V1 is local only: there is deliberately no network request or claim of a transmitted signup.
