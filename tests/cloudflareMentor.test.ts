import { describe, expect, it, vi } from 'vitest'
import { onRequest } from '../functions/api/mentor'

const url = 'https://doloop.example.test/api/mentor'

describe('Cloudflare Mentor adapter', () => {
  it('exposes demo availability without getting an external provider', async () => {
    const response = await onRequest({ request: new Request(url), env: {} })
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(JSON.stringify(await response.json())).not.toContain('NVIDIA_NIM_API_KEY')
  })
  it('rejects big streamed bodies even without content-length', async () => {
    const response = await onRequest({ request: new Request(url, { method: 'POST', headers: { Origin: new URL(url).origin, 'Content-Type': 'application/json' }, body: 'x'.repeat(65000) }), env: {} })
    expect(response.status).toBe(413)
    expect((await response.json()).error).toBe('too_large')
  })
  it('requires a same-origin JSON POST and protects errors', async () => {
    for (const [origin, expected] of [['', 403], [new URL(url).origin, 415]] as const) {
      const request = new Request(url, { method: 'POST', headers: { Origin: origin }, body: '{}' })
      const res = await onRequest({ request, env: {} })
      expect(res.status).toBe(expected)
      expect(res.headers.get('x-content-type-options')).toBe('nosniff')
    }
  })
  it('keeps unsupported methods out of the mentor handler', async () => {
    const response = await onRequest({ request: new Request(url, { method: 'DELETE' }), env: {} })
    expect(response.status).toBe(405)
  })
})


describe('Workers AI provider', () => {
  const chat = (body = JSON.stringify({ mode: 'hint', messages: [{ role: 'user', content: 'How do I start this layout?' }] })) =>
    new Request(url, { method: 'POST', body, headers: { Origin: new URL(url).origin, 'Content-Type': 'application/json', 'CF-Connecting-IP': 'worker-test' } })

  it('reports binding without inference and generates a bounded English mentor reply', async () => {
    const run = vi.fn().mockResolvedValueOnce({ response: '{"allow":true}' })
      .mockResolvedValueOnce({ response: 'Start with the main heading.' })
      .mockResolvedValueOnce({ response: '{"allow":true}' })
    const env = { AI: { run } }
    expect(await (await onRequest({ request: new Request(url), env })).json()).toEqual({ configured: true })
    expect(run).not.toHaveBeenCalled()
    const res = await onRequest({ request: chat(), env })
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ reply: 'Start with the main heading.' })
    expect(run).toHaveBeenCalledWith(expect.stringContaining('@cf/'), {
      messages: [
        { role: 'system', content: expect.stringContaining('match the latest learner question') },
        { role: 'user', content: expect.stringContaining('How do I start this layout?') },
      ],
      max_tokens: 300, temperature: 0.4, stream: false,
    })
  })

  it('refuses POSTs from another website before inference', async () => {
    const run = vi.fn()
    const request = new Request(url, { method: 'POST', body: '{}', headers: { Origin: 'https://evil.example' } })
    expect((await onRequest({ request, env: { AI: { run } } })).status).toBe(403)
    expect(run).not.toHaveBeenCalled()
  })

  it('validates before inference', async () => {
    const run = vi.fn()
    expect((await onRequest({ request: chat('{}'), env: { AI: { run } } })).status).toBe(400)
    expect(run).not.toHaveBeenCalled()
  })

  it('reports exhausted allowance without leaking the upstream error', async () => {
    const run = vi.fn().mockRejectedValue(new Error('3036: PRIVATE details'))
    const res = await onRequest({ request: chat(), env: { AI: { run } } })
    expect(res.status).toBe(429)
    expect(await res.json()).toEqual({ error: 'daily_quota', message: expect.stringContaining('demo mode') })
  })

  it('keeps capacity limits and empty results distinct', async () => {
    const run = vi.fn().mockRejectedValueOnce({ status: 429 }).mockResolvedValueOnce({ response: '   ' })
    const env = { AI: { run } }
    expect(await (await onRequest({ request: chat(), env })).json()).toMatchObject({ error: 'upstream_rate_limited' })
    expect(await (await onRequest({ request: chat(), env })).json()).toMatchObject({ error: 'upstream_bad_reply' })
  })
})

it('accepts structured review objects and keeps malformed decisions closed', async () => {
  for (const allow of [true, 'true']) {
    const run = vi.fn()
      .mockResolvedValueOnce({ response: { allow } })
      .mockResolvedValueOnce({ choices: [{ message: { content: 'Try padding.' } }] })
      .mockResolvedValueOnce({ response: { allow: true } })
    const request = new Request(url, {
      method: 'POST', headers: { Origin: new URL(url).origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'hint', messages: [{ role: 'user', content: 'Explain padding' }] }),
    })
    const res = await onRequest({ request, env: { AI: { run } } })
    expect(run.mock.calls[0][1].response_format.json_schema.required).toEqual(['allow'])
    expect(res.status).toBe(allow === true ? 200 : 502)
  }
})

const voiceRequest = () => new Request(url, {method:'POST',headers:{Origin:new URL(url).origin,'Content-Type':'application/json','CF-Connecting-IP':'voice-worker-test'},body:JSON.stringify({voice:true,mode:'guide',messages:[{role:'user',content:'How do I change the page background color?'}],workspace:{title:'CSS practice',html:'<main>Hello</main>',css:'body {}',checks:[]}})})
describe('voice reply model compatibility',()=>{
  it('disables Gemma reasoning and uses the current completion limit',async()=>{
    const run=vi.fn().mockResolvedValueOnce({response:{allow:true}}).mockResolvedValueOnce({choices:[{message:{content:'Try setting a background-color on body.'}}]}).mockResolvedValueOnce({response:{allow:true}})
    const result=await onRequest({request:voiceRequest(),env:{AI:{run}}})
    expect(result.status).toBe(200)
    expect(await result.json()).toMatchObject({reply:'Try setting a background-color on body.'})
    expect(run.mock.calls[1][0]).toBe('@cf/google/gemma-4-26b-a4b-it')
    expect(run.mock.calls[1][1]).toMatchObject({max_completion_tokens:150,chat_template_kwargs:{enable_thinking:false}})
    expect(run.mock.calls[1][1]).not.toHaveProperty('max_tokens')
    expect(run).toHaveBeenCalledTimes(3)
  })
  it('uses one bounded fallback when Gemma returns reasoning without a reply; reviews the fallback',async()=>{
    const run=vi.fn().mockResolvedValueOnce({response:{allow:true}}).mockResolvedValueOnce({choices:[{message:{content:null,reasoning_content:'private reasoning'}}]}).mockResolvedValueOnce({response:'Look at the CSS background-color property.'}).mockResolvedValueOnce({response:{allow:true}})
    const result=await onRequest({request:voiceRequest(),env:{AI:{run}}})
    expect(result.status).toBe(200)
    expect(await result.json()).toMatchObject({reply:'Look at the CSS background-color property.'})
    expect(run.mock.calls[2][0]).toBe('@cf/meta/llama-3.3-70b-instruct-fp8-fast')
    expect(run.mock.calls[2][1].max_tokens).toBe(150)
    expect(run.mock.calls[3][1].response_format).toBeDefined()
    expect(run).toHaveBeenCalledTimes(4)
  })
  it('never falls back after quota, rate, or authentication errors',async()=>{
    for(const failure of [{code:3036},{status:429},{status:403}]){
      const run=vi.fn().mockResolvedValueOnce({response:{allow:true}}).mockRejectedValueOnce(failure)
      const result=await onRequest({request:voiceRequest(),env:{AI:{run}}})
      expect(result.status).toBe(failure.status===403?502:429)
      expect(run).toHaveBeenCalledTimes(2)
    }
  })
  it('fails closed before reply inference if the input safety review is unreadable',async()=>{
    const run=vi.fn().mockResolvedValueOnce({response:'not JSON'})
    expect((await onRequest({request:voiceRequest(),env:{AI:{run}}})).status).toBe(502)
    expect(run).toHaveBeenCalledOnce()
  })
})
