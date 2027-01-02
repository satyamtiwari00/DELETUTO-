/// <reference types="vite/client" />
import { afterEach, expect, it, vi } from 'vitest'
import vercel from '../api/mentor'
import netlify from '../netlify/functions/mentor.mts'
import { onRequest as metrics } from '../functions/api/admin-metrics'
import { handleServerMentor } from '../api/_lib/mentorAccess'
import { postMentor } from '../src/services/mentor/serverProvider'

const env = {
  NVIDIA_NIM_API_KEY: 'fixture',
  VITE_DOLOOP_SUPABASE_URL: 'https://fixture.supabase.co',
  VITE_DOLOOP_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
}
const authorization = 'Bearer fixture.token.signature.test'
const body = { mode: 'ask', messages: [{ role: 'user', content: 'Kya tum code likh sakte ho?' }] }
const profile = { id: '00000000-0000-4000-8000-000000000002', app_metadata: { provider: 'google' }, email_confirmed_at: '2026-12-24' }
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })

it.each(['vercel', 'netlify'])('%s gates live replies on a verified unrestricted session', async host => {
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value)
  vi.stubGlobal('Netlify', { env: { get: (key: string) => process.env[key] } })
  async function send(token?: string) {
    const headers: Record<string, string> = token ? { authorization: token } : {}
    if (host === 'netlify') {
      return (await netlify(new Request('https://fixture.test/api/mentor', {
        method: 'POST', headers, body: JSON.stringify(body),
      }), { ip: host })).status
    }
    const status = vi.fn().mockReturnThis()
    await vercel({ method: 'POST', headers, body }, { status, setHeader: vi.fn(), json: vi.fn() })
    return status.mock.calls[0][0]
  }
  const fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
  expect(await send()).toBe(401)
  expect(fetchMock).not.toHaveBeenCalled()
  for (const role of ['blocked', 'member']) {
    fetchMock.mockResolvedValueOnce(Response.json(profile)).mockResolvedValueOnce(Response.json(role))
    expect(await send(authorization)).toBe(role === 'member' ? 200 : 403)
  }
  expect(fetchMock).toHaveBeenCalledTimes(4)
})

it('caps requests from one verified account even as the network changes', async () => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => Response.json(url.endsWith('/user')
    ? { ...profile, id: '00000000-0000-4000-8000-000000000003' } : 'owner')))
  for (let i = 0; i <= 20; i++) {
    const res = await handleServerMentor({ env, body, method: 'POST', ip: 'fixture-' + i }, authorization)
    expect(res.status).toBe(i < 20 ? 200 : 429)
  }
})

it('rejects oversized Netlify streams by byte length before auth', async () => {
  const request = new Request('https://fixture.test/api/mentor', { method: 'POST', body: 'क'.repeat(24000) })
  expect((await netlify(request, {})).status).toBe(413)
})

it('only queries owner metrics after confirming the owner role', async () => {
  const prepare = vi.fn(() => ({ all: async () => ({ results: [] }) }))
  const send = (token?: string) => metrics({
    request: new Request('https://fixture.test/api/admin-metrics', { headers: token ? { authorization: token } : {} }),
    env: { ...env, MENTOR_LIMITS: { prepare } },
  })
  const fetchMock = vi.fn().mockResolvedValueOnce(Response.json('member')).mockResolvedValueOnce(Response.json('owner'))
  vi.stubGlobal('fetch', fetchMock)
  expect((await send()).status).toBe(401)
  expect((await send(authorization)).status).toBe(403)
  expect(prepare).not.toHaveBeenCalled()
  expect((await send(authorization)).status).toBe(200)
  expect(prepare).toHaveBeenCalledOnce()
})

it('keeps server diagnostics out of client errors', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'internal', message: 'private diagnostics' }, { status: 500 })))
  await expect(postMentor(body)).rejects.toMatchObject({ code: 'unavailable', message: expect.not.stringContaining('private diagnostics') })
})
