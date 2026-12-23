import { describe, expect, it, vi } from 'vitest'
import {
  buildSystemPrompt,
  createNimProvider,
  createRateLimiter,
  handleMentor,
  validateRequest,
  type MentorRequest,
} from '../api/_lib/mentorCore'

const okBody = { mode: 'ask', language: 'en', hintLevel: 1, messages: [{ role: 'user', content: 'What is a variable?' }] }
const env = { NVIDIA_NIM_API_KEY: 'test-key-never-real' }

const reply = (content: string, status = 200) =>
  vi.fn(async (_url: unknown, init?: RequestInit) => {
    const guard = JSON.parse(String(init?.body)).max_tokens === 32
    return new Response(JSON.stringify({ model: 'm', choices: [{ message: { content: guard ? '{"allow":true}' : content } }] }), { status })
  })

describe('validateRequest', () => {
  it('accepts a normal request', () => expect(validateRequest(okBody).ok).toBe(true))
  it('rejects unknown mode, bad role, empty text, long text and a non-user last message', () => {
    expect(validateRequest({ ...okBody, mode: 'root' }).ok).toBe(false)
    expect(validateRequest({ ...okBody, messages: [{ role: 'system', content: 'x' }] }).ok).toBe(false)
    expect(validateRequest({ ...okBody, messages: [{ role: 'user', content: '  ' }] }).ok).toBe(false)
    expect(validateRequest({ ...okBody, messages: [{ role: 'user', content: 'a'.repeat(4001) }] }).ok).toBe(false)
    expect(validateRequest({ ...okBody, messages: [{ role: 'assistant', content: 'hi' }] }).ok).toBe(false)
    expect(validateRequest('nope').ok).toBe(false)
  })
  it('rejects bad hint levels and languages', () => {
    expect(validateRequest({ ...okBody, hintLevel: 4 }).ok).toBe(false)
    expect(validateRequest({ ...okBody, language: 'fr' }).ok).toBe(false)
  })
  it('requires rubric and explanation for evaluate mode', () => {
    expect(validateRequest({ mode: 'evaluate', language: 'en', hintLevel: 1 }).ok).toBe(false)
  })
})

describe('buildSystemPrompt', () => {
  const base = validateRequest({ ...okBody, language: 'hinglish', mode: 'hint', hintLevel: 2 }) as { ok: true; value: MentorRequest }
  it('includes language, hint level and honesty rules', () => {
    const p = buildSystemPrompt(base.value)
    expect(base.value.language).toBe('en')
    expect(p).toMatch(/Reply in simple English only/)
    expect(p).toMatch(/hint level for this challenge: 2 of 3/i)
    expect(p).toMatch(/cannot browse the internet/i)
  })
  it('asks for the code or error in debug mode', () => {
    const d = validateRequest({ ...okBody, mode: 'debug' }) as { ok: true; value: MentorRequest }
    expect(buildSystemPrompt(d.value)).toMatch(/pasted the relevant code or the exact error/)
  })
})

describe('handleMentor', () => {
  it('GET reports configuration without leaking the key', async () => {
    const r = await handleMentor({ method: 'GET', body: undefined, ip: '1', env })
    expect(r.body).toEqual({ configured: true })
    expect(JSON.stringify(r)).not.toContain('test-key')
    const none = await handleMentor({ method: 'GET', body: undefined, ip: '1', env: {} })
    expect(none.body).toEqual({ configured: false })
  })
  it('returns a clear configuration error when the key is missing', async () => {
    const r = await handleMentor({ method: 'POST', body: okBody, ip: '2', env: {}, limiter: createRateLimiter() })
    expect(r.status).toBe(503)
    expect(r.body.error).toBe('not_configured')
  })
  it('rejects other methods and invalid bodies', async () => {
    expect((await handleMentor({ method: 'PUT', body: okBody, ip: '3', env })).status).toBe(405)
    expect((await handleMentor({ method: 'POST', body: { mode: 'x' }, ip: '3', env, limiter: createRateLimiter() })).status).toBe(400)
    expect((await handleMentor({ method: 'POST', body: '{bad', ip: '3', env, limiter: createRateLimiter() })).status).toBe(400)
  })
  it('calls the provider with the key in the header only and returns the reply', async () => {
    const fetchImpl = reply('Hello learner')
    const r = await handleMentor({ method: 'POST', body: okBody, ip: '4', env, fetchImpl, limiter: createRateLimiter() })
    expect(r.status).toBe(200)
    expect(r.body.reply).toBe('Hello learner')
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://integrate.api.nvidia.com/v1/chat/completions')
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer test-key-never-real')
    const sent = JSON.parse(init.body as string)
    expect(sent.model).toBe('nvidia/nemotron-3-ultra-550b-a55b')
    expect(JSON.stringify(sent)).not.toContain('test-key')
    expect(sent.messages[0].role).toBe('system')
  })
  it('strips think blocks from replies', async () => {
    const r = await handleMentor({ method: 'POST', body: okBody, ip: '5', env, fetchImpl: reply('<think>hidden</think>Answer'), limiter: createRateLimiter() })
    expect(r.body.reply).toBe('Answer')
  })
  it('maps upstream failures to safe errors without leaking details', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const cases: [number, number, string][] = [[401, 502, 'upstream_auth'], [429, 429, 'upstream_rate_limited'], [500, 502, 'upstream_error']]
    for (const [up, status, code] of cases) {
      const fetchImpl = vi.fn(async () => new Response('secret upstream body test-key', { status: up }))
      const r = await handleMentor({ method: 'POST', body: okBody, ip: 'x', env, fetchImpl, limiter: createRateLimiter() })
      expect(r.status).toBe(status)
      expect(r.body.error).toBe(code)
      expect(JSON.stringify(r)).not.toMatch(/secret upstream|test-key/)
    }
    const timeout = vi.fn(async () => { throw Object.assign(new Error('x'), { name: 'AbortError' }) })
    expect((await handleMentor({ method: 'POST', body: okBody, ip: 'x', env, fetchImpl: timeout, limiter: createRateLimiter() })).status).toBe(504)
    const logged = log.mock.calls.flat().join(' ')
    expect(logged).not.toContain('test-key')
    log.mockRestore()
  })
  it('treats an empty model reply as an error', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const r = await handleMentor({ method: 'POST', body: okBody, ip: 'e', env, fetchImpl: reply('   '), limiter: createRateLimiter() })
    expect(r.body.error).toBe('upstream_bad_reply')
  })
  it('rate limits per client', async () => {
    const limiter = createRateLimiter(60_000, 2)
    const fetchImpl = reply('ok')
    const call = () => handleMentor({ method: 'POST', body: okBody, ip: 'same', env, fetchImpl, limiter })
    expect((await call()).status).toBe(200)
    expect((await call()).status).toBe(200)
    const third = await call()
    expect(third.status).toBe(429)
    expect(third.headers?.['Retry-After']).toBeTruthy()
    expect((await handleMentor({ method: 'POST', body: okBody, ip: 'other', env, fetchImpl, limiter })).status).toBe(200)
  })
  it('rejects non-approved upstream destinations before sending credentials', async () => {
    const fetchImpl = reply('x')
    const p = createNimProvider({ ...env, NVIDIA_NIM_BASE_URL: 'https://other.example/v1' }, fetchImpl)
    await expect(p.complete({ messages: [], maxTokens: 10, temperature: 0, signal: new AbortController().signal })).rejects.toThrow()
    expect(fetchImpl).not.toHaveBeenCalled()
  })
})
