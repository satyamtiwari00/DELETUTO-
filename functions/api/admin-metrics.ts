type Env = {
  VITE_DOLOOP_SUPABASE_URL?: string
  VITE_DOLOOP_SUPABASE_PUBLISHABLE_KEY?: string
  MENTOR_LIMITS?: { prepare(sql: string): { all(): Promise<{ results: unknown[] }> } }
}
export async function onRequest({request,env}: {request:Request;env:Env}) {
  const headers = {'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"}
  const fail = (status:number) => Response.json({error:'Unavailable'}, {status,headers})
  if(request.method!=='GET') return fail(405)
  const token=request.headers.get('authorization')
  if(!token || !/^Bearer [a-zA-Z0-9_.-]{20,8192}$/.test(token)) return fail(401)
  const key=env.VITE_DOLOOP_SUPABASE_PUBLISHABLE_KEY
  const host=env.VITE_DOLOOP_SUPABASE_URL?.replace(/\/$/,'')
  if(!host || !/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(host) || !key || !env.MENTOR_LIMITS) return fail(503)
  try {
    const r=await fetch(host+'/rest/v1/rpc/doloop_access',{
      method:'POST',redirect:'error',headers:{authorization:token,apikey:key,'content-type':'application/json'},body:'{}',signal:AbortSignal.timeout(6000)
    })
    if(!r.ok || await r.json()!=='owner') return fail(403)
    const rows=await env.MENTOR_LIMITS.prepare("SELECT day,replies,limited,rejected,errors,quota FROM mentor_daily WHERE day >= date('now','-6 days') ORDER BY day DESC").all()
    return Response.json(rows.results,{headers})
  } catch { return fail(503) }
}
