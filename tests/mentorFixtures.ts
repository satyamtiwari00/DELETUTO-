import { DatabaseSync } from 'node:sqlite'
import { vi } from 'vitest'

export function d1() {
  const db = new DatabaseSync(':memory:')
  db.exec('CREATE TABLE mentor_limits(bucket TEXT PRIMARY KEY, window_id INTEGER NOT NULL, hits INTEGER NOT NULL)')
  return { prepare: (sql: string) => ({ bind: (...args: (number | string)[]) => ({
    run: async () => db.prepare(sql).run(...args), first: async () => db.prepare(sql).get(...args),
  }) }) }
}
export const origin = 'https://fixture.test'
export const authEnv = {VITE_DOLOOP_SUPABASE_URL: 'https://fixture.supabase.co', VITE_DOLOOP_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test'}
export const account = '00000000-0000-4000-8000-000000000001'
export function signedIn(role = 'member') {
  return vi.stubGlobal('fetch', vi.fn(async (url: string) => url.endsWith('/auth/v1/user') ? Response.json({id: account, app_metadata: {provider: 'google'}, email_confirmed_at: '2026-12-24'}) : Response.json(role)))
}
