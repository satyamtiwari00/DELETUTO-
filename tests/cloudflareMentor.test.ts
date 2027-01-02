import { afterEach, describe, expect, it, vi } from 'vitest'
import { onRequest } from '../functions/api/mentor'

const url = 'https://doloop.example.test/api/mentor'

const headers = { Origin: new URL(url).origin, 'Content-Type': 'application/json', 'CF-Connecting-IP': 'worker-test', Authorization: 'Bearer fixture.token.signature.test' }
function signedInEnv(run: (model: string, input: unknown) => Promise<unknown>) {
  vi.stubGlobal('fetch', vi.fn(async (path: string) => path.endsWith('/auth/v1/user')
    ? Response.json({ id: '00000000-0000-4000-8000-000000000001', app_metadata: { provider: 'google' }, email_confirmed_at: '2026-12-24' })
    : Response.json('member')))
  return {
    AI: { run }, VITE_DOLOOP_SUPABASE_URL: 'https://fixture.supabase.co',
    VITE_DOLOOP_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
    MENTOR_LIMITS: { prepare: () => ({ bind: () => ({ first: async () => ({ hits: 1 }), run: async () => {} }) }) },
  }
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
    new Request(url, { method: 'POST', body, headers })

  it('reports binding without inference and generates a bounded English mentor reply', async () => {
    const run = vi.fn().mockResolvedValueOnce({ response: '{"allow":true}' })
      .mockResolvedValueOnce({ response: 'Start with the main heading.' })
      .mockResolvedValueOnce({ response: '{"allow":true}' })
    const env = signedInEnv(run)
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
    expect((await onRequest({ request, env: signedInEnv(run) })).status).toBe(403)
    expect(run).not.toHaveBeenCalled()
  })

  it('validates before inference', async () => {
    const run = vi.fn()
    expect((await onRequest({ request: chat('{}'), env: signedInEnv(run) })).status).toBe(400)
    expect(run).not.toHaveBeenCalled()
  })

  it('reports exhausted allowance without leaking the upstream error', async () => {
    const run = vi.fn().mockRejectedValue(new Error('3036: PRIVATE details'))
    const res = await onRequest({ request: chat(), env: signedInEnv(run) })
    expect(res.status).toBe(429)
    expect(await res.json()).toEqual({ error: 'daily_quota', message: expect.stringContaining('demo mode') })
  })

  it('keeps capacity limits and empty results distinct', async () => {
    const run = vi.fn().mockRejectedValueOnce({ status: 429 }).mockResolvedValueOnce({ response: '   ' })
    const env = signedInEnv(run)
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
      method: 'POST', headers,
      body: JSON.stringify({ mode: 'hint', messages: [{ role: 'user', content: 'Explain padding' }] }),
    })
    const res = await onRequest({ request, env: signedInEnv(run) })
    expect(run.mock.calls[0][1].response_format.json_schema.required).toEqual(['allow'])
    expect(res.status).toBe(allow === true ? 200 : 502)
  }
})

it('requires the shared limiter even on a custom domain with only an AI binding', async () => {
  const run = vi.fn()
  const env = { AI: { run } }
  const request = new Request(url, { method: 'POST', headers, body: JSON.stringify({
    mode: 'hint', messages: [{ role: 'user', content: 'Explain spacing.' }],
  }) })
  expect(await (await onRequest({ request: new Request(url), env })).json()).toEqual({ configured: false })
  expect((await onRequest({ request, env })).status).toBe(503)
  expect(run).not.toHaveBeenCalled()
})
