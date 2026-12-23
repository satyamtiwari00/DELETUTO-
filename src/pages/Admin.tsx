import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowDownToLine, RefreshCw, ShieldCheck } from 'lucide-react'
import { doloopAuth, signOutHere } from '../services/doloopAuth'
import { challenges, getChallenge } from '../data'
import { freePaths } from '../lib/freePaths'
import { webTasks } from '../lib/webPilot'
import './admin.css'

type Daily = {day:string;replies:number;limited:number;rejected:number;errors:number;quota:number}
type Report = {
  total:number;recent:number;blocked:number;drafts:number;revised:number;open:number
  people:{id:string;email:string;verified:boolean;seen:string|null;owner:boolean;blocked:boolean}[]
  inbox:{id:string;category:string;body:string;stamp:string;resolved:boolean}[]
  logs:{stamp:string;action:string;target:string}[]
  activity:{name:string;drafts:number;revised:number}[]
  copy:Record<string,string>
}
const sections = ['Overview','Accounts','Content','Inbox','Security','Recovery']
const items = [
  {key:'notice', title:'Workspace announcement', original:''},
  ...freePaths.map(p=>({key:'path-'+p.id,title:p.label+' · Path introduction',original:p.description})),
  ...webTasks.map(t=>({key:'task-'+t.id,title:'Web · '+t.title,original:t.brief})),
  ...challenges.filter(c=>freePaths.some(p=>p.projects.some(id=>id===c.id))).map(c=>({key:'challenge-'+c.id,title:'Challenge · '+c.title,original:c.objective})),
]
function date(value:string|null) {
  return value ? new Date(value).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'}) : 'No sign-in'
}
function download(r:Report,d:Daily[]|null) {
  const {total,recent,blocked,drafts,revised,open,activity}=r
  const payload = {generated:new Date().toISOString(), accounts:total, signedInLast7Days:recent,cloudRestricted:blocked,syncedDrafts:drafts,resavedDrafts:revised,openReports:open,activity,mentorUTC:d}
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}))
  a.download='deletuto-report-'+payload.generated.slice(0,10)+'.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
export default function Admin() {
  const [account,setAccount]=useState<string|null>()
  useEffect(()=>{
    if (!doloopAuth) { setAccount(null); return }
    const {data}=doloopAuth.auth.onAuthStateChange((_,s)=>setAccount(s?.user.id ?? null))
    return ()=>data.subscription.unsubscribe()
  },[])
  return <div className="ops">
    <header><div><Link to="/app"><ArrowLeft size={16}/> DELETUTO</Link><span>Administration</span>
      {account && <button onClick={()=>void signOutHere()}>Sign out</button>}</div></header>
    <main>{account === undefined ? <p role="status">Checking session…</p> : !account ?
      <section className="ops-lock"><ShieldCheck size={32}/><h1>Owner access</h1><p>Sign in with the owner account. From Overview, open Admin panel in the workspace footer.</p><Link className="ops-primary" to="/account">Sign in</Link></section>
      : <Console key={account}/>}</main>
  </div>
}
function Console() {
  const [section,select]=useState('Overview')
  const [report,setReport]=useState<Report|null>(null)
  const [daily,setDaily]=useState<Daily[]|null>(null)
  const [page,setPage]=useState(0)
  const [filter,setFilter]=useState('')
  const [search,setSearch]=useState('')
  const [refresh,update]=useState(0)
  const [busy,setBusy]=useState(true)
  const [note,notify]=useState('')
  const [error,fail]=useState('')
  const [key,choose]=useState('notice')
  const [draft,edit]=useState<string>()
  const item=items.find(t=>t.key===key)!
  useEffect(()=>{
    let live=true
    const ctrl=new AbortController()
    async function read() {
      if(!doloopAuth) return
      setBusy(true); fail('')
      try {
        const {data,error}=await doloopAuth.rpc('doloop_admin',{op:'read',subject:filter,page_no:page})
        if(!live) return
        if(error || !data) {
          setReport(null); setDaily(null)
          fail(error?.code==='42501' ? 'Only the verified owner can access this panel.' : 'Could not load the panel. Check your connection and retry.')
          return
        }
        setReport(data as Report)
        const {data:{session}}=await doloopAuth.auth.getSession()
        if(!live || !session) return
        const res=await fetch('/api/admin-metrics',{headers:{Authorization:'Bearer '+session.access_token},redirect:'error',cache:'no-store',signal:ctrl.signal})
        const rows=res.ok ? await res.json() : null
        if(live) setDaily(Array.isArray(rows)?rows:null)
      } catch {
        if(live) { setDaily(null); fail('Some reports could not load. Retry to refresh.') }
      } finally { if(live) setBusy(false) }
    }
    void read()
    return ()=>{live=false; ctrl.abort()}
  },[filter,page,refresh])
  async function change(op:string,subject:string,val='') {
    if(busy || !doloopAuth) return
    setBusy(true); fail(''); notify('')
    try {
      const {error}=await doloopAuth.rpc('doloop_admin',{op,subject,val})
      if(error) { if(error.code==='42501')setReport(null); throw error }
      if(op==='publish') edit(undefined)
      notify(op==='publish' ? (val.trim() ? 'Published. Learners see the change on refresh.' : 'Override removed.') : 'Change saved.')
      update(x=>x+1)
    } catch { fail('Change not confirmed. Refresh before retrying.'); setBusy(false) }
  }
  const r=report
  const text=draft ?? r?.copy[key] ?? item.original
  const replies=daily?.reduce((sum,x)=>sum+x.replies,0)
  const retry=<button disabled={busy} onClick={()=>update(x=>x+1)}><RefreshCw size={15}/>{busy?'Loading…':'Refresh'}</button>
  if(!r) return <section className="ops-lock"><h1>Owner access</h1><p role="status">{error || 'Checking permissions…'}</p>{retry}</section>
  return <>
    <div className="ops-top"><div><p className="ops-kicker">OWNER CONSOLE</p><h1>{section}</h1></div><div className="ops-line">{retry}
      <button className="ops-primary" onClick={()=>download(r,daily)}><ArrowDownToLine size={16}/>Export report</button></div></div>
    <nav aria-label="Administration">{sections.map(s=><button key={s} aria-current={section===s?'page':undefined} onClick={()=>{select(s);notify('')}}>{s}{s==='Inbox' && r.open>0 ? ' ('+r.open+')':''}</button>)}</nav>
    {error && <p role="alert">{error}</p>}{note && <p role="status">{note}</p>}
    {section==='Overview' && <>
      <div className="ops-grid">{[['Accounts',r.total],['Signed in · 7 days',r.recent],['Synced drafts',r.drafts],['AI replies · 7 days',replies??'Unavailable']].map(([label,value])=><section key={label}><p>{label}</p><b>{value}</b></section>)}</div>
      <section><h2>Practice activity</h2><p>{r.revised} of {r.drafts} synced drafts were saved more than once. These counts exclude local work and do not measure completion or skill gain.</p>
        {!r.activity.length && <p>No synced drafts yet.</p>}
        {r.activity.map(a=><div className="ops-row" key={a.name}><strong>{getChallenge(a.name)?.title || a.name}</strong><span>{a.drafts} drafts · {a.revised} saved again</span></div>)}
      </section>
      <section><h2>Workspace announcement</h2><p>{r.copy.notice || 'No announcement is live.'}</p><button onClick={()=>{select('Content');choose('notice');edit(undefined)}}>Manage announcement</button></section>
    </>}
    {section==='Accounts' && <section><h2>Accounts · {r.blocked} restricted</h2><p>Restrictions stop cloud draft access and new reports. Google sign-in, public practice and local files remain available. Google handles email verification.</p>
      <form className="ops-line" onSubmit={e=>{e.preventDefault();setFilter(search.trim());setPage(0)}}><input aria-label="Search email" type="search" placeholder="Search email" value={search} onChange={e=>setSearch(e.target.value)}/><button>Search</button></form>
      {!r.people.length && <p>No accounts on this page.</p>}
      {r.people.map(u=><div className="ops-row" key={u.id}><div><strong>{u.email}</strong><p>{u.verified?'Verified':'Unverified'} · {date(u.seen)}</p></div>
        {u.owner?<span>Owner</span>:<button disabled={busy} onClick={()=>{if(confirm((u.blocked?'Restore':'Restrict')+' cloud access for '+u.email+'?')) void change(u.blocked?'unblock':'block',u.id)}}>{u.blocked?'Restore access':'Restrict access'}</button>}</div>)}
      <div className="ops-line"><button disabled={busy||page===0} onClick={()=>setPage(page-1)}>Previous</button>Page {page+1}<button disabled={busy||r.people.length<30} onClick={()=>setPage(page+1)}>Next</button></div>
    </section>}
    {section==='Content' && <section><h2>Publish practice copy</h2><p>Update introductions, task briefs and challenge objectives. Keep instructions consistent with existing checks. Announcements appear inside the workspace.</p>
      <label>Placement<select value={key} onChange={e=>{choose(e.target.value);edit(undefined);notify('')}}>{items.map(x=><option key={x.key} value={x.key}>{x.title}</option>)}</select></label>
      <label>Public text<textarea rows={6} maxLength={1200} value={text} onChange={e=>edit(e.target.value)} /></label>
      <p>{text.length} / 1200 · Plain text only</p>
      <div className="ops-line"><button className="ops-primary" disabled={busy||!text.trim()||text.length>1200} onClick={()=>{if(confirm('Publish this text to the workspace?'))void change('publish',key,text)}}>Publish</button>
      <button disabled={busy||!r.copy[key]} onClick={()=>{if(confirm('Remove this published change?'))void change('publish',key)}}>{key==='notice'?'Remove notice':'Restore original'}</button></div>
    </section>}
    {section==='Inbox' && <section><h2>Feedback and bugs</h2><p>{r.open} open · Up to 100 reports, open first. Email support is separate.</p>
      {!r.inbox.length && <p>No reports yet.</p>}
      {r.inbox.map(t=><article key={t.id}><strong>{t.category} · {t.resolved?'Resolved':'Open'}</strong><p>{date(t.stamp)}</p><p style={{whiteSpace:'pre-wrap'}}>{t.body}</p><button disabled={busy} onClick={()=>void change(t.resolved?'reopen':'resolve',t.id)}>{t.resolved?'Reopen':'Resolve'}</button></article>)}</section>}
    {section==='Security' && <>
      <section><h2>Mentor traffic</h2><p>20 requests per IP per five-minute window. Daily response counts in UTC since monitoring began. Limits and rejected requests can include normal retries. These are not provider credits or confirmed attacks.</p>
      {!daily ? <p>Traffic unavailable. Refresh to retry.</p> : !daily.length ? <p>No recorded responses in seven days.</p> : daily.map(d=><div className="ops-row" key={d.day}><strong>{d.day}</strong><span>{d.replies} replies · {d.quota} daily quota denials · {d.limited} limited · {d.rejected} rejected · {d.errors} errors</span></div>)}</section>
      <section><h2>Recent admin changes</h2>{!r.logs.length && <p>No changes yet.</p>}{r.logs.map((l,i)=><div className="ops-row" key={i}><strong>{l.action} · {l.target}</strong><span>{date(l.stamp)}</span></div>)}</section>
    </>}
    {section==='Recovery' && <section><h2>Local workspace recovery</h2><p>Export your own data in Settings, then choose the JSON file to test recovery in memory. Existing workspaces are skipped. This does not restore attachments, conversations or assessment history.</p><Link className="ops-primary" to="/settings#your-data">Open backup tools</Link>
      <h2>Cloud drafts</h2><p>{r.drafts} synced drafts. Automatic off-site backup is not configured. The report export contains counts only. It cannot restore account data.</p></section>}
  </>
}
