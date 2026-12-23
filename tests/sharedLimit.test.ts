import { it, expect } from 'vitest'
import { reserveSlot, onRequest } from '../functions/api/mentor'

it('returns the remaining window when the shared counter refuses a slot', async () => {
  const db = { prepare: () => ({ bind: () => ({ first: async () => null, run: async () => undefined }) }) }
  expect(await reserveSlot(db, 'synthetic', 301000)).toBe(299)
})
it('does not run production inference without the shared binding', async () => {
  const origin = 'https://doloopskill.pages.dev'
  const request = new Request(origin + '/api/mentor', {
    method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: '{}',
  })
  expect((await onRequest({ request, env: {} })).status).toBe(503)
})
