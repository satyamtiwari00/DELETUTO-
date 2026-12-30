import { useEffect, useRef, useState, type MutableRefObject } from 'react'

export type GlyphMoundVariant = 'glyph' | 'dots'
export type GlyphMoundPhase = 'idle' | 'loading' | 'ready' | 'permission' | 'recording' | 'finalizing' | 'error'
export function AiMicIcon({size=20}: {size?:number}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true"><g fill="currentColor"><path fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M17 11a5 5 0 0 1-10 0V7a5 5 0 0 1 5-5m8 9a8 8 0 0 1-8 8m0 0a8 8 0 0 1-8-8m8 8v3m2.333-17.354a2.67 2.67 0 0 0 2.313-2.313C16.67 2.15 16.816 2 17 2s.331.15.354.333a2.67 2.67 0 0 0 2.313 2.313c.183.023.333.17.333.354s-.15.331-.333.354a2.67 2.67 0 0 0-2.313 2.313C17.33 7.85 17.184 8 17 8s-.331-.15-.354-.333a2.67 2.67 0 0 0-2.313-2.313C14.15 5.33 14 5.184 14 5s.15-.331.333-.354"/></g></svg>
}
interface GlyphMoundVoiceInputProps {
  variant?: GlyphMoundVariant
  phase: GlyphMoundPhase
  /** Actual recognized text supplied by the speech engine, never a canned phrase. */
  transcript: string
  level: MutableRefObject<number>
  disabled?: boolean
  onPress: () => void
  className?: string
}
const clamp = (v:number)=>Math.max(0,Math.min(1,v))
const hash=(a:number,b:number,c:number)=>{const v=Math.sin(a*12.9898+b*78.233+c*37.719)*43758.5453;return v-Math.floor(v)}
const glyphs=['.,:;~-=+','()/|1?ijltfrxvn','JUYXCLQ0Zmwqpdbkhao','*#%&8$BMW@']
type Particle={born:number;dur:number;x0:number;y0:number;x1:number;y1:number;cx:number;cy:number;size:number}
export default function GlyphMoundVoiceInput({variant='glyph',phase,transcript,level,onPress,disabled,className=''}:GlyphMoundVoiceInputProps){
  const card=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null),wordsRef=useRef<HTMLSpanElement[]>([])
  const previous=useRef<string[]>([]),particles=useRef<Particle[]>([]),clock=useRef(0)
  const live=phase==='recording',thinking=phase==='finalizing',busy=phase==='loading'||phase==='permission'||thinking
  const [seconds,setSeconds]=useState(0)
  const words=transcript.trim()?transcript.trim().split(/\s+/):[]
  // Revisions from streaming ASR replace earlier hypotheses rather than appending duplicates.
  useEffect(()=>{
    const prev=previous.current;previous.current=words
    if(!live||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
    const rect=card.current?.getBoundingClientRect();if(!rect)return
    let prefix=0;while(prefix<prev.length&&prefix<words.length&&prev[prefix]===words[prefix])prefix++
    for(let i=prefix;i<Math.min(words.length,prefix+12);i++){
      const r=wordsRef.current[i]?.getBoundingClientRect();if(!r)continue
      for(let k=0;k<Math.min(20,8+words[i].length);k++){
        const a=hash(i,k,1),b=hash(i,k,2),c=hash(i,k,3)
        const sx=rect.width*(.52+(a-.5)*.14),sy=rect.height-12-38*clamp(level.current*8)
        const x1=r.left-rect.left+b*r.width,y1=r.top-rect.top+r.height*.5+(c-.5)*r.height*.6
        particles.current.push({born:clock.current+k*.008,dur:.4+c*.22,x0:sx,y0:sy,x1,y1,cx:(sx+x1)/2+(a-.5)*35,cy:Math.min(sy,y1)-18*b,size:1+b})
      }
    }
    particles.current=particles.current.slice(-240)
  // Transcript is the only event that creates particles.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[transcript,live])
  useEffect(()=>{
    if(!live){setSeconds(0);return}
    const start=performance.now();setSeconds(0);const t=setInterval(()=>setSeconds(Math.min(60,Math.floor((performance.now()-start)/1000))),250)
    return()=>clearInterval(t)
  },[live])
  const state=useRef({live,thinking,variant});state.current={live,thinking,variant}
  useEffect(()=>{
    const element=card.current,cv=canvas.current,ctx=cv?.getContext('2d');if(!element||!cv||!ctx)return
    let w=0,h=0,dpr=1,visible=true,raf=0,last=performance.now(),envelope=0,smoothed=0
    const mq=window.matchMedia('(prefers-reduced-motion: reduce)')
    const resize=()=>{const r=element.getBoundingClientRect();w=r.width;h=r.height;dpr=Math.min(window.devicePixelRatio||1,2);cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)}
    resize();const ro=new ResizeObserver(resize);ro.observe(element)
    const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting});io.observe(element)
    const tick=(now:number)=>{
      raf=requestAnimationFrame(tick)
      const dt=Math.min(.05,(now-last)/1000);last=now
      if(!visible||document.hidden||w===0)return
      clock.current+=dt;const t=clock.current,{live,thinking,variant:v}=state.current,reduced=mq.matches
      const target=live?1:thinking ? .24 : 0
      envelope+=(target-envelope)*Math.min(1,dt*(target>envelope?5:8))
      smoothed+=(clamp(level.current*10)-smoothed)*Math.min(1,dt*12)
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h)
      const center=w*(.52+(reduced?0:.018*Math.sin(t*1.1)))
      const base=h-5
      const mono=v==='glyph',pitch=mono?5:4.8,rows=mono?12:18,rh=mono?7.6:4.8
      const cols=Math.floor((w-8)/pitch),offset=(w-cols*pitch)/2
      ctx.font='500 7.8px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';ctx.textAlign='center';ctx.textBaseline='middle'
      if(envelope>.008){
        for(let i=0;i<cols;i++){
          const x=offset+(i+.5)*pitch,dx=Math.abs(x-center)/(w*.33)
          const tri=Math.max(0,1-dx)**1.15,gauss=Math.exp(-(((x-center)/(w*.15))**2))
          const loud=live? .22+.78*smoothed:.37
          const height=envelope*68*(.59*tri+.41*gauss)*loud
          for(let row=0;row<rows;row++){
            const y=(row+.5)*rh,d=height-y,n=hash(i,row,reduced?0:Math.floor(t*11))
            const floor=envelope*Math.exp(-(((x-center)/(w*.34))**8))
            if(d<0&&(row>0||floor<.2)&& (reduced||d< -10||n>.055*envelope))continue
            const density=clamp((d/28+.27)*(.75+.45*n))
            const alpha=(.17+.78*density)*Math.min(1,envelope*3)
            ctx.fillStyle='rgba(244,244,244,'+alpha.toFixed(3)+')'
            if(mono){const tier=glyphs[density<.12?0:density<.38?1:density<.62?2:3];ctx.fillText(tier[Math.min(tier.length-1,Math.floor(n*tier.length))],x,base-y+2)}
            else{ctx.beginPath();ctx.arc(x,base-y, .45+1.7*density,0,Math.PI*2);ctx.fill()}
          }
        }
      }
      if(reduced){particles.current=[];return}
      particles.current=particles.current.filter(p=>{
        const age=t-p.born;if(age<0)return true
        const u=clamp(age/p.dur);if(age>p.dur+.22)return false
        const q=u<.5?4*u*u*u:1-(-2*u+2)**3/2,a=1-q
        const x=a*a*p.x0+2*a*q*p.cx+q*q*p.x1,y=a*a*p.y0+2*a*q*p.cy+q*q*p.y1
        ctx.fillStyle='rgba(244,244,244,'+(1-clamp((age-p.dur)/.22)).toFixed(3)+')';ctx.fillRect(x-p.size/2,y-p.size/2,p.size,p.size);return true
      })
    }
    raf=requestAnimationFrame(tick)
    return()=>{cancelAnimationFrame(raf);ro.disconnect();io.disconnect();particles.current=[]}
  },[level])
  const title=phase==='idle'||phase==='error'?'Load voice model':phase==='ready'?'Start speaking':phase==='recording'?'Stop':phase==='permission'?'Allow microphone':phase==='loading'?'Loading model':'Transcribing'
  const placeholder=phase==='recording'?'Listening…':phase==='finalizing'?'Transcribing…':phase==='loading'?'Preparing the voice model…':phase==='permission'?'Allow microphone access…':phase==='idle'||phase==='error'?'Tap the key to prepare voice typing':'Tap the key and speak'
  return <div className={'relative w-full mx-auto '+className} style={{maxWidth:440}}>
    <div ref={card} className="relative overflow-hidden rounded-[22px] border border-white/10" style={{height:136,background:'#181818',color:'#f4f4f4',colorScheme:'dark',boxShadow:'inset 0 1px 0 rgba(255,255,255,.06)'}}>
      <div className="absolute left-[18px] top-[15px] right-[86px] max-h-[78px] overflow-y-auto text-[14px] leading-[19.5px]">
        {words.length?<p className="m-0 break-words">{words.map((word,i)=><span key={i+':'+word} ref={e=>{if(e)wordsRef.current[i]=e}} className="inline-block motion-safe:animate-[glyph-land_.38s_ease-out_both]">{word}{'\u00a0'}</span>)}</p>:<span className="text-[#a1a1aa]">{placeholder}</span>}
      </div>
      <canvas ref={canvas} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" />
      <div className="absolute right-[16px] top-[15px] flex items-center gap-1.5 text-[11px] text-[#a1a1aa] tabular-nums" aria-hidden="true">
        {(live||thinking)&&<><span className={'size-[5px] rounded-full bg-white '+(thinking?'motion-safe:animate-pulse':'')}/>{thinking?'thinking':Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')}</>}
      </div>
      <button type="button" aria-label={title} title={title} disabled={busy||disabled} onClick={onPress} className="absolute bottom-[21px] right-[14px] grid size-[44px] place-items-center rounded-full bg-white/10 text-white outline-none transition-[background,transform] hover:bg-white/20 active:scale-95 focus-visible:ring-2 focus-visible:ring-white/60 disabled:opacity-60">
        {live?<span className="size-[11px] rounded-[2.5px] bg-white"/>:busy?<span className="flex gap-[3px] motion-safe:animate-pulse">{[0,1,2].map(i=><span key={i} className="size-[3.5px] rounded-full bg-white"/>)}</span>:<AiMicIcon size={19}/>}
      </button>
    </div>
  </div>
}

/** Tiny glyph mound in the existing composer toolbar. Driven solely by actual microphone RMS. */
export function InlineGlyphMound({level}:{level:MutableRefObject<number>}) {
  const ref=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const canvas=ref.current,ctx=canvas?.getContext('2d');if(!canvas||!ctx)return
    let raf=0,smoothLevel=0
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dpr=Math.min(devicePixelRatio||1,2),w=44,h=24
    canvas.width=w*dpr;canvas.height=h*dpr
    const color=getComputedStyle(canvas).color
    const tick=(t:number)=>{
      raf=requestAnimationFrame(tick)
      if(document.hidden)return
      smoothLevel+=(Math.min(1,Math.max(0,level.current*14))-smoothLevel)*.2
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h)
      ctx.font='500 5px ui-monospace,monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color
      for(let i=0;i<12;i++){
        const mound=(1-Math.abs(i-5.5)/6)**1.1
        const top=(2+21*smoothLevel)*mound
        for(let j=0;j<5;j++) if(j*4.1<top){const n=hash(i,j,reduced?0:Math.floor(t/85));ctx.globalAlpha=.25+.7*n;ctx.fillText(glyphs[1][Math.floor(n*glyphs[1].length)],3+i*3.45,h-2-j*4.1)}
      }
      ctx.globalAlpha=1
    }
    raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf)
  },[level])
  return <canvas ref={ref} aria-hidden="true" className="h-6 w-11 shrink-0 text-text-2" />
}
