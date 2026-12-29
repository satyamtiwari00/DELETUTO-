import { useEffect, useRef, type MutableRefObject } from 'react'

type VoicePhase = 'ready'|'permission'|'listening'|'transcribing'|'thinking'|'speaking'

/** Render the waveform locally; the analyser reads amplitude only, never stores audio. */
export function LiveMentorOrb({phase, analyser}: {phase: VoicePhase; analyser: MutableRefObject<AnalyserNode | null>}) {
  const front = useRef<SVGPathElement>(null), back = useRef<SVGPathElement>(null)
  const line = useRef<SVGPathElement>(null), glow = useRef<SVGPathElement>(null)
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0, start = performance.now(), smooth = 0
    const samples = new Uint8Array(256)
    function draw(now:number) {
      const time = reduce ? 0 : (now-start)/1000
      let strength=phase==='speaking'?1.3:phase==='thinking'||phase==='transcribing'?.55:.43
      if (phase==='listening') {
        let amplitude=0
        if (analyser.current) {
          analyser.current.getByteTimeDomainData(samples)
          amplitude=Math.sqrt(samples.reduce((v,x)=>v+((x-128)/128)**2,0)/samples.length)
        }
        smooth=.8*smooth+.2*Math.min(1,amplitude*9)
        strength=.20+smooth*1.8
      }
      function ribbon(shift:number, amp:number) {
        const top:string[]=[], bottom:string[]=[], center:string[]=[]
        for (let i=0;i<=80;i++) {
          const u=i/80,x=39+u*282,env=Math.pow(Math.sin(Math.PI*u),2.4)
          const y=180+Math.sin(u*23+time*2.2+shift)*5*env*strength
          const width=env*(2+amp*strength*(.22+.78*Math.abs(Math.sin(u*18-time*2.8+shift))))*(.7+.3*Math.sin(u*10+time))
          top.push(x.toFixed(1)+' '+(y-width).toFixed(1)); bottom.unshift(x.toFixed(1)+' '+(y+width).toFixed(1)); center.push(x.toFixed(1)+' '+y.toFixed(1))
        }
        return {ribbon:'M'+top.join(' L')+' L'+bottom.join(' L')+'Z',line:'M'+center.join(' L')}
      }
      const a=ribbon(0,43), b=ribbon(2.4,31)
      front.current?.setAttribute('d',a.ribbon); back.current?.setAttribute('d',b.ribbon)
      line.current?.setAttribute('d',a.line); glow.current?.setAttribute('d',a.line)
      if (!reduce) raf=requestAnimationFrame(draw)
    }
    raf=requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [phase, analyser])
  return <div className="lm-glass-orb" data-phase={phase}><div className="lm-orb-glow" aria-hidden/><svg viewBox="0 0 360 360" aria-hidden="true"><defs>
<radialGradient id="lm-core" cx="42%" cy="36%" r="70%"><stop stopColor="#20283d"/><stop offset=".38" stopColor="#151b2c"/><stop offset=".76" stopColor="#303f59"/><stop offset=".94" stopColor="#8291ad"/><stop offset="1" stopColor="#e3e8f3"/></radialGradient>
<radialGradient id="lm-shell" cx="30%" cy="15%" r="100%"><stop stopColor="#cfdbec" stopOpacity=".65"/><stop offset=".28" stopColor="#7b8fae" stopOpacity=".18"/><stop offset=".57" stopColor="#212b40" stopOpacity=".15"/><stop offset=".8" stopColor="#192235" stopOpacity=".5"/><stop offset="1" stopColor="#c0cae1" stopOpacity=".75"/></radialGradient>
<linearGradient id="lm-layer" x1=".14" y1="0" x2=".84" y2="1"><stop stopColor="#d1dbea" stopOpacity=".65"/><stop offset=".28" stopColor="#6984aa" stopOpacity=".14"/><stop offset=".55" stopColor="#222e45" stopOpacity=".5"/><stop offset="1" stopColor="#c3d2e7" stopOpacity=".65"/></linearGradient>
<linearGradient id="lm-wave" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#c3cbff" stopOpacity=".95"/><stop offset=".5" stopColor="#5969cb" stopOpacity=".32"/><stop offset="1" stopColor="#9baaff" stopOpacity=".8"/></linearGradient>
<radialGradient id="lm-shine"><stop stopColor="#f3f7ff" stopOpacity=".72"/><stop offset="1" stopColor="#f3f7ff" stopOpacity="0"/></radialGradient>
<clipPath id="lm-clip"><circle cx="180" cy="180" r="143"/></clipPath><filter id="lm-soft"><feGaussianBlur stdDeviation="5"/></filter><filter id="lm-waveglow"><feGaussianBlur stdDeviation="4"/></filter></defs>
<circle cx="180" cy="180" r="143" fill="url(#lm-core)" stroke="#a5b2ca" strokeOpacity=".6" strokeWidth="1.2"/>
<g clipPath="url(#lm-clip)" className="lm-orb-shell"><path fill="url(#lm-shell)" stroke="#c5d6ed" strokeOpacity=".22" strokeWidth="1.3" d="M39 175C43 95 93 37 174 36C243 37 296 70 311 135C329 202 304 277 248 307C190 337 93 309 53 255C34 228 33 201 39 175Z"/><path fill="url(#lm-layer)" stroke="#b8c9e4" strokeOpacity=".28" d="M49 168C51 109 84 67 123 59C174 47 199 83 246 96C290 108 312 137 308 181C304 225 274 291 230 306C182 324 154 281 111 266C73 253 45 222 49 168Z"/><path fill="#151b2d" fillOpacity=".54" stroke="#acbed7" strokeOpacity=".25" d="M65 175C68 116 94 82 134 77C179 71 188 95 231 106C276 117 294 143 297 184C300 231 266 278 232 289C188 304 150 265 120 257C83 246 62 218 65 175Z"/><ellipse cx="99" cy="100" rx="49" ry="13" transform="rotate(-43 99 100)" fill="url(#lm-shine)" filter="url(#lm-soft)"/><path d="M46 187C37 110 105 45 177 41" fill="none" stroke="#dce7f6" strokeWidth="5" strokeOpacity=".23" filter="url(#lm-soft)"/><path d="M235 310C280 297 319 257 322 209" fill="none" stroke="#dce7f6" strokeWidth="5" strokeOpacity=".3" filter="url(#lm-soft)"/><path ref={glow} fill="none" stroke="#a3b0ff" strokeWidth="12" opacity=".27" filter="url(#lm-waveglow)" d=""/><path ref={back} fill="url(#lm-wave)" opacity=".5" d=""/><path ref={front} fill="url(#lm-wave)" stroke="#b6c3ff" strokeOpacity=".65" strokeWidth="1" d=""/><path ref={line} fill="none" stroke="#d6ddff" strokeWidth="1.4" opacity=".85" d=""/></g><circle cx="180" cy="180" r="143" fill="none" stroke="#c2cde3" strokeOpacity=".25" strokeWidth="2"/>
</svg></div>
}
