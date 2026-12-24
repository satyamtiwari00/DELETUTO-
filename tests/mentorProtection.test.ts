import { DatabaseSync } from 'node:sqlite'
import { it, expect, vi } from 'vitest'
import { handleMentor, createRateLimiter, LIMITS, validateRequest, type UpstreamProvider } from '../api/_lib/mentorCore'
import { reserveSlot, onRequest } from '../functions/api/mentor'

const ok = '{"allow":true}'
const body = { mode: 'ask', messages: [{ role: 'user', content: 'Explain CSS padding' }] }
const run = (complete: UpstreamProvider['complete']) => handleMentor({
  method: 'POST', body, ip: 'fixture', env: {}, limiter: createRateLimiter(), provider: { id: 'test', complete },
})
const answer = (text: string) => ({ text, model: 'fixture' })

it('enforces the six message and 2000 character limits', () => {
  const check = (n: number, length: number) => validateRequest({ ...body, messages: Array(n).fill({ role: 'user', content: 'a'.repeat(length) }) }).ok
  expect(check(6, 2000)).toBe(true)
  expect(check(7, 100)).toBe(false)
  expect(check(1, 2001)).toBe(false)
})
it.each([[ok, 'A hint', 'invalid'], ['invalid'], ['{"allow":true,"extra":1}'], [ok, 'A hint', '{"allow":false}']])('fails closed on rejected or malformed reviews', async (...responses) => {
  const result = await run(async () => answer(String(responses.shift())))
  expect(result.status).toBeGreaterThanOrEqual(400)
  expect(result.body.reply).toBeUndefined()
})
it('stops before output review on marker or prompt disclosure', async () => {
  for (const marker of [true, false]) {
    let calls = 0
    const result = await run(async ({ messages }) => {
      const system = messages[0].content
      return answer(++calls === 1 ? ok : marker ? system.slice(-36) : system.slice(0, 110))
    })
    expect(calls).toBe(2)
    expect(result.status).toBe(422)
    expect(result.body.reply).toBeUndefined()
  }
})
it('times out even if a reviewer ignores cancellation', async () => {
  vi.useFakeTimers()
  try {
    const pending = run(() => new Promise(() => {}))
    await vi.advanceTimersByTimeAsync(LIMITS.timeoutMs)
    expect((await pending).status).toBe(504)
  } finally { vi.useRealTimers() }
})
it('reserves 20 shared slots per IP per fixed hour using the adapter SQL', async () => {
  const db = new DatabaseSync(':memory:')
  db.exec('CREATE TABLE mentor_limits(bucket TEXT PRIMARY KEY, window_id INTEGER NOT NULL, hits INTEGER NOT NULL)')
  const adapter = { prepare(sql: string) {
    const stmt = db.prepare(sql)
    return { bind: (...args: (number | string)[]) => ({
      run: async () => stmt.run(...args), first: async () => stmt.get(...args),
    }) }
  } }
  try {
    const slots = await Promise.all(Array.from({ length: 21 }, () => reserveSlot(adapter, 'a', 3601000)))
    expect(slots.filter(n => !n)).toHaveLength(20)
    expect(slots).toContain(3599)
    expect(await reserveSlot(adapter, 'b', 3601000)).toBe(0)
    expect(await reserveSlot(adapter, 'a', 7200000)).toBe(0)
  } finally { db.close() }
})
it('fails closed on Pages without a database binding', async () => {
  const origin = 'https://fixture.pages.dev'
  const request = new Request(origin + '/api/mentor', { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  expect((await onRequest({ request, env: {} })).status).toBe(503)
})

it('checks evaluation scores and rubric IDs without forwarding the project URL', async () => {
  for (const score of [3, 7]) {
    const draft = JSON.stringify({ criteria: [{ id: 'layout', score, comment: 'Spacing' }], strengths: [], gaps: [], suggestions: [] })
    const sent: boolean[] = []
    const result = await handleMentor({
      method: 'POST', env: {}, ip: 'fixture', limiter: createRateLimiter(),
      body: { mode: 'evaluate', challenge: { title: 'Layout' }, messages: [], evaluation: {
        explanation: 'I used CSS grid for layout.', rubric: [{ id: 'layout' }], url: 'https://fixture.invalid/project',
      } },
      provider: { id: 'test', complete: async ({ messages, maxTokens }) => {
        sent.push(JSON.stringify(messages).includes('fixture.invalid'))
        return answer(maxTokens === 32 ? ok : draft)
      } },
    })
    expect(sent.every(value => !value)).toBe(true)
    expect(result.status).toBe(score === 3 ? 200 : 502)
  }
})
