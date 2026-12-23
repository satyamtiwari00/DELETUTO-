import { afterEach, describe, expect, it, vi } from 'vitest'
import { onRequest } from '../functions/api/mentor'

const url = 'https://doloop.example.test/api/mentor'

const supabase = { VITE_DOLOOP_SUPABASE_URL: 'https://db.example.test', VITE_DOLOOP_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test' }
const signedIn = (run: unknown) => {
  vi.stubGlobal('fetch', vi.fn().mockImplementation(async () => Response.json(true)))
  return { ...supabase, AI: { run: run as never } }
}
afterEach(() => vi.unstubAllGlobals())

describe('Cloudflare Mentor adapter', () => {
  it('exposes demo availability without getting an external provider', async () => {
    const response = await onRequest({ request: new Request(url), env: {} })
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(JSON.stringify(await response.json())).not.toContain('NVIDIA_NIM_API_KEY')
  })
  it('rejects big streamed bodies even without content-length', async () => {
    const response = await onRequest({ request: new Request(url, { method: 'POST', body: 'x'.repeat(65000) }), env: {} })
    expect(response.status).toBe(413)
    expect((await response.json()).error).toBe('too_large')
  })
  it('keeps unsupported methods out of the mentor handler', async () => {
    const response = await onRequest({ request: new Request(url, { method: 'DELETE' }), env: {} })
    expect(response.status).toBe(405)
  })
})


describe('Workers AI provider', () => {
  const chat = (body = JSON.stringify({ mode: 'hint', messages: [{ role: 'user', content: 'How do I start this layout?' }] })) =>
    new Request(url, { method: 'POST', body, headers: { 'CF-Connecting-IP': 'worker-test', Authorization: 'Bearer test.token' } })

  it('reports binding without inference and generates a bounded English mentor reply', async () => {
    const run = vi.fn().mockResolvedValue({ response: 'Start with the main heading.' })
    const env = signedIn(run)
    expect(await (await onRequest({ request: new Request(url), env })).json()).toEqual({ configured: true })
    expect(run).not.toHaveBeenCalled()
    const res = await onRequest({ request: chat(), env })
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ reply: 'Start with the main heading.' })
    expect(run).toHaveBeenCalledWith(expect.stringContaining('@cf/'), {
      messages: [
        { role: 'system', content: expect.stringContaining('Reply in simple English only') },
        { role: 'user', content: 'How do I start this layout?' },
      ],
      max_tokens: 500, temperature: 0.4, stream: false,
    })
  })

  it('refuses POSTs from another website before inference', async () => {
    const run = vi.fn()
    const request = new Request(url, { method: 'POST', body: '{}', headers: { Origin: 'https://evil.example' } })
    expect((await onRequest({ request, env: signedIn(run) })).status).toBe(403)
    expect(run).not.toHaveBeenCalled()
  })

  it('validates before inference', async () => {
    const run = vi.fn()
    expect((await onRequest({ request: chat('{}'), env: signedIn(run) })).status).toBe(400)
    expect(run).not.toHaveBeenCalled()
  })

  it('reports exhausted allowance without leaking the upstream error', async () => {
    const run = vi.fn().mockRejectedValue(new Error('3036: PRIVATE details'))
    const res = await onRequest({ request: chat(), env: signedIn(run) })
    expect(res.status).toBe(429)
    expect(await res.json()).toEqual({ error: 'daily_quota', message: expect.stringContaining('demo mode') })
  })

  it('keeps capacity limits and empty results distinct', async () => {
    const run = vi.fn().mockRejectedValueOnce({ status: 429 }).mockResolvedValueOnce({ response: '   ' })
    const env = signedIn(run)
    expect(await (await onRequest({ request: chat(), env })).json()).toMatchObject({ error: 'upstream_rate_limited' })
    expect(await (await onRequest({ request: chat(), env })).json()).toMatchObject({ error: 'upstream_bad_reply' })
  })
})

describe('Mentor lock', () => {
  const post = (headers: Record<string, string> = {}) => new Request(url, { method: 'POST', headers, body: JSON.stringify({ mode: 'ask', messages: [{ role: 'user', content: 'Hi' }] }) })
  const token = { Authorization: 'Bearer test.token' }
  it.each([
    ['no token', {}, Response.json(true), 401],
    ['rejected token', token, new Response('', { status: 401 }), 401],
    ['limit reached', token, Response.json(false), 429],
    ['database down', token, new Response('', { status: 500 }), 503],
  ] as const)('never runs the AI: %s', async (_name, headers, reply, status) => {
    const run = vi.fn()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply))
    expect((await onRequest({ request: post(headers), env: { ...supabase, AI: { run } } })).status).toBe(status)
    expect(run).not.toHaveBeenCalled()
  })
})
