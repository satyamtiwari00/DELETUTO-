import {galleryChallenge} from '../data/challenges'
export const SCREEN_WIDTH=390
export type Measurement={width:number;viewport:number;horizontalOverflow:number;gap:number;visibleCards:number;columns?:string}
export type CheckResult={measurement:Measurement;checks:{id:string;label:string;passed:boolean;detail:string}[];passed:boolean;message:string}
type Rect={left:number;right:number;top:number;bottom:number;width:number;height:number}
const round=(value:number)=>Math.round(value*10)/10
export function nearestGap(cards:Rect[]):number {
 const gaps:number[]=[]
 for(let i=0;i<cards.length;i++)for(let j=i+1;j<cards.length;j++){
  const a=cards[i],b=cards[j],xOverlap=Math.min(a.right,b.right)-Math.max(a.left,b.left),yOverlap=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)
  if(xOverlap>0&&yOverlap>0)gaps.push(-1)
  else if(yOverlap>1)gaps.push(Math.max(a.left,b.left)-Math.min(a.right,b.right))
  else if(xOverlap>1)gaps.push(Math.max(a.top,b.top)-Math.min(a.bottom,b.bottom))
 }
 return gaps.length?round(Math.min(...gaps)):0
}
export function gradeGallery(m:Measurement):CheckResult{
 const viewport=SCREEN_WIDTH; const visible=m.visibleCards===4; const fit=visible&&m.width<=viewport+.5
 const overflow=visible&&m.horizontalOverflow<=.5
 const gap=visible&&m.gap>=11.95
 const checks=[
  {id:'fit',label:galleryChallenge.criteria[0].label,passed:fit,detail:visible?`${round(m.width)}px used / ${viewport}px available`:'All four photo cards must remain visible.'},
  {id:'overflow',label:galleryChallenge.criteria[1].label,passed:overflow,detail:visible?m.horizontalOverflow>.5?`${round(m.horizontalOverflow)}px extends beyond the screen`:'No horizontal scroll or clipped cards':'Keep every photo card visible; do not hide them.'},
  {id:'gap',label:galleryChallenge.criteria[2].label,passed:gap,detail:visible?`Smallest card gap: ${round(Math.max(0,m.gap))}px (minimum 12px)`:'Show all cards before checking their spacing.'},
 ]
 const passed=checks.every(c=>c.passed)
 let message:string
 if(!visible) message='Not yet. Make all four photos visible and usable. Do not hide, shrink to zero, or clip cards just to remove overflow.'
 else if(!fit||!overflow) message=`Not yet. Your gallery uses ${round(m.width)}px on a ${viewport}px screen (${round(Math.max(0,m.horizontalOverflow))}px horizontal overflow). ${m.columns==='220px 220px'||Math.abs(m.width-474)<.2?'Two fixed 220px columns plus the gap are too wide.':'Your rendered cards or gallery extend outside the available width.'} Try flexible columns using 1fr, or use one column on mobile.`
 else if(!gap)message=`Not yet. The gallery fits, but the smallest gap is ${round(Math.max(0,m.gap))}px. Set gap to at least 12px and make sure the cards do not overlap.`
 else message=m.width>=389.5?galleryChallenge.successMessage:`Fits the screen. ${round(m.width)}px ≤ 390px.`
 return {measurement:m,checks,passed,message}
}
export function measureGallery(doc:Document):Measurement|undefined{
 const gallery=doc.querySelector<HTMLElement>('.gallery')
 const view=doc.defaultView
 if(!gallery||!view)return undefined
 const cards=Array.from(doc.querySelectorAll<HTMLElement>('.photo-card'))
 const g=gallery.getBoundingClientRect(), gs=view.getComputedStyle(gallery)
 const rects=cards.map(c=>c.getBoundingClientRect())
 // A hidden or tiny image, or visibility/opacity tricks, must not receive proof.
 const visibleAncestors=[doc.documentElement,doc.body,gallery].every(el=>{const s=view.getComputedStyle(el);return s.display!=='none'&&s.visibility!=='hidden'&&Number(s.opacity)>0});
 const galleryShown=visibleAncestors&&gs.display!=='none'&&gs.visibility!=='hidden'&&Number(gs.opacity)>0&&g.width>0&&g.height>0
 const visibleCards=cards.filter((c,i)=>{
  const r=rects[i],s=view.getComputedStyle(c),img=c.querySelector('img')
  const ir=img?.getBoundingClientRect(),is=img&&view.getComputedStyle(img)
  return galleryShown&&s.visibility!=='hidden'&&s.display!=='none'&&Number(s.opacity)>0&&r.width>=30&&r.height>=30&&ir&&is&&ir.width>=30&&ir.height>=22&&is.visibility!=='hidden'&&is.display!=='none'&&Number(is.opacity)>0
 }).length
 const pad=Number.parseFloat(gs.paddingRight)||0
 const left=Math.min(g.left,...rects.map(r=>r.left))
 const right=Math.max(g.right,...rects.map(r=>r.right+pad))
 const width=round(Math.max(g.width,gallery.scrollWidth,right-left))
 const actualViewport=doc.documentElement.clientWidth||SCREEN_WIDTH
 const overflow=round(Math.max(0,width-SCREEN_WIDTH,doc.documentElement.scrollWidth-SCREEN_WIDTH,doc.body.scrollWidth-SCREEN_WIDTH,-left,right-SCREEN_WIDTH))
 return {width,viewport:actualViewport,horizontalOverflow:overflow,gap:nearestGap(rects),visibleCards,columns:gs.gridTemplateColumns}
}
