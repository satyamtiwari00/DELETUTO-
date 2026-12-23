import {forwardRef,useImperativeHandle,useLayoutEffect,useRef,useState} from 'react'
import desert from '../assets/desert.jpg?inline'
import river from '../assets/river.jpg?inline'
import mountains from '../assets/mountains.jpg?inline'
import volcano from '../assets/volcano.jpg?inline'
import {measureGallery,SCREEN_WIDTH,type Measurement} from '../lib/checkGallery'
const photos=[['Lake Nasser',desert],['Rio Negro',river],['Sierra Nevada',mountains],['Tambora caldera',volcano]]
const docSource=`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><style>
*{box-sizing:border-box}html{width:100%;margin:0;scrollbar-width:none}body{margin:0;background:#f6f7f9;color:#17181b;font-family:Arial,sans-serif;min-height:100vh}header{padding:16px 9px 9px;font-size:18px;font-weight:700;letter-spacing:-.5px}header small{display:block;font-size:11px;font-weight:400;color:#62646b;margin-top:3px}.photo-card{margin:0;min-width:0;background:#fff;border:1px solid #d8dbe2;border-radius:6px;overflow:hidden}.photo-card img{display:block;width:100%;height:89px;object-fit:cover}.photo-card figcaption{padding:7px;font-size:11px;font-weight:600;color:#2c313a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}footer{padding:8px 9px;color:#6b7280;font-size:9px}html::-webkit-scrollbar{width:0;height:0}
</style><style id="user-style"></style></head><body><header>Earth from above<small>Four views from orbit</small></header><div class="gallery">${photos.map(([label,src])=>`<figure class="photo-card"><img src="${src}" alt="${label}"><figcaption>${label}</figcaption></figure>`).join('')}</div><footer>Photo credit: NASA / JSC · Practice gallery</footer></body></html>`
export type FrameHandle={measure:()=>Measurement|undefined}
export const GalleryFrame=forwardRef<FrameHandle,{css:string;title:string;compact?:boolean;onMeasure?:(m:Measurement)=>void;height?:number}>(({css,title,onMeasure,height=343,compact=false},ref)=>{
 const iframe=useRef<HTMLIFrameElement>(null);const wrapper=useRef<HTMLDivElement>(null)
 const [scale,setScale]=useState(.72);const [loaded,setLoaded]=useState(false)
 const read=()=>{
  const doc=iframe.current?.contentDocument;if(!doc)return
  const style=doc.getElementById('user-style');if(!style)return
  // CSS is assigned as text to a static sandboxed document, never interpolated into HTML.
  style.textContent=css
  return measureGallery(doc)
 }
 useImperativeHandle(ref,()=>({measure:read}),[css])
 useLayoutEffect(()=>{if(!wrapper.current)return;const el=wrapper.current
  const update=()=>setScale(Math.min(1,el.clientWidth/SCREEN_WIDTH))
  update();const observer=new ResizeObserver(update);observer.observe(el);return()=>observer.disconnect()
 },[])
 useLayoutEffect(()=>{if(!loaded)return;const m=read();if(m)onMeasure?.(m)},[css,loaded]) // web layout is synchronously measured after applying the CSS
 return <div ref={wrapper} className={`gallery-frame ${compact?'gallery-frame-compact':''}`} style={{height:height*scale}}>
 <iframe ref={iframe} title={title} sandbox="allow-same-origin" srcDoc={docSource} onLoad={()=>{setLoaded(true);const m=read();if(m)onMeasure?.(m)}} style={{width:SCREEN_WIDTH,height,transform:`scale(${scale})`}}/>
 </div>
})
