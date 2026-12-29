import { describe, expect, it, vi, afterEach } from 'vitest'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { onRequest, validVoiceWav } from '../functions/api/mentor-voice'
import { handleMentor, validateRequest, createRateLimiter } from '../api/_lib/mentorCore'
import { encodeVoiceWav } from '../src/services/mentor/voiceWav'

const origin = 'https://fixture.test'
const audio = encodeVoiceWav(new Float32Array(16000).fill(0.1), 16000)
function db() {
  const sql = new DatabaseSync(':memory:')
  sql.exec('CREATE TABLE mentor_limits(bucket TEXT PRIMARY KEY, window_id INTEGER NOT NULL, hits INTEGER NOT NULL)')
  return { prepare: (q: string) => ({ bind: (...values: (string|number)[]) => ({
    first: async () => sql.prepare(q).get(...values), run: async () => sql.prepare(q).run(...values),
  }) }) }
}
const request = (body: ArrayBuffer = audio, from = origin, auth = true) => new Request(origin + '/api/mentor-voice', {
  method: 'POST', body, headers: { Origin: from, 'Content-Type': 'audio/wav', 'CF-Connecting-IP': '203.0.113.20',
    ...(auth?{Authorization:'Bearer fixture.token.signature.test'}:{}) },
})
function fixture(){
  vi.stubGlobal('fetch', vi.fn(async (url: string)=>url.endsWith('/auth/v1/user')?Response.json({
    id:'00000000-0000-4000-8000-000000000001', app_metadata:{provider:'google'},email_confirmed_at:'2026-12-24'
  }):Response.json('member')))
  const run=vi.fn(async()=>({text:'How do I centre a div?'}))
  return {run,env:{MENTOR_LIMITS:db(),VITE_DOLOOP_SUPABASE_URL:'https://fixture.supabase.co',VITE_DOLOOP_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test',AI:{run}}}
}
afterEach(()=>vi.unstubAllGlobals())

describe('voice recording security',()=>{
  it('includes the voice endpoint in the Cloudflare Pages function routes',()=>{
    const routing = JSON.parse(readFileSync('public/_routes.json', 'utf8'))
    expect(routing.include).toContain('/api/mentor-voice')
    expect(routing.exclude).not.toContain('/api/mentor-voice')
  })
  it('permits only bounded 16kHz mono PCM and rejects forged length',()=>{
    expect(validVoiceWav(new Uint8Array(audio))).toBe(true)
    const tampered=audio.slice(0);new DataView(tampered).setUint32(40,99999,true)
    expect(validVoiceWav(new Uint8Array(tampered))).toBe(false)
    expect(validVoiceWav(new Uint8Array(640046))).toBe(false)
  })
  it('requires verified user and same origin before inference',async()=>{
    const {run,env}=fixture()
    expect((await onRequest({request:request(audio,'https://foreign.test'),env})).status).toBe(403)
    expect((await onRequest({request:request(audio,origin,false),env})).status).toBe(401)
    expect(run).not.toHaveBeenCalled()
  })
  it('rejects malformed audio and stops at daily limit',async()=>{
    const {run,env}=fixture()
    const capped={...env,MENTOR_ACCOUNT_DAILY_MAX:'1'}
    expect((await onRequest({request:request(new ArrayBuffer(50)),env:capped})).status).toBe(400)
    const response=await onRequest({request:request(),env:capped})
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({text:'How do I centre a div?'})
    expect((await onRequest({request:request(),env:capped})).status).toBe(429)
    expect(run).toHaveBeenCalledOnce()
  })
  it('blocks account burst using the existing bucket',async()=>{
    const {run,env}=fixture()
    for(let i=0;i<3;i++)expect((await onRequest({request:request(),env})).status).toBe(200)
    const fourth=await onRequest({request:request(),env})
    expect(fourth.status).toBe(429);expect(Number(fourth.headers.get('Retry-After'))).toBeGreaterThan(0)
    expect(run).toHaveBeenCalledTimes(3)
  })
  it('accepts bounded workspace context only in voice mode, redacts secrets and retains safety review',async()=>{
    const body={voice:true,mode:'guide',messages:[{role:'user',content:'What is wrong with my project?'}],workspace:{title:'Layout',html:'<h1>Hello</h1> password="Secret123"',css:'a'.repeat(3000),checks:['Needs work: responsive CSS']}}
    expect(validateRequest({...body,voice:false}).ok).toBe(false)
    const parsed=validateRequest(body)
    expect(parsed.ok&&parsed.value.workspace?.css.length).toBe(2400)
    const provider={id:'mock',complete:vi.fn(async (args:{maxTokens:number;messages:{content:string}[]})=>({text:args.maxTokens===32?'{"allow":true}':'Try changing your CSS.',model:'fixture'}))}
    const result=await handleMentor({method:'POST',body,ip:'fixture',env:{},limiter:createRateLimiter(),provider})
    expect(result.status).toBe(200)
    expect(provider.complete).toHaveBeenCalledTimes(3)
    expect(JSON.stringify(provider.complete.mock.calls)).toContain('responsive CSS')
    expect(JSON.stringify(provider.complete.mock.calls)).not.toContain('Secret123')
  })
})
