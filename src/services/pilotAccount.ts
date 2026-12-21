import { createClient } from '@supabase/supabase-js'
import { decodeSnapshot, type SyncSnapshot } from '../lib/pilotSync'
import { PILOT_STORE_LIMIT, type PilotData } from '../lib/webPilot'

const url = import.meta.env.VITE_DOLOOP_SUPABASE_URL
const key = import.meta.env.VITE_DOLOOP_SUPABASE_PUBLISHABLE_KEY

export const account = url?.startsWith('https://') && key?.startsWith('sb_publishable_')
  ? createClient(url, key, { auth: { flowType: 'pkce' } }) : null

export const PILOT_TABLE = 'doloop_pilot_progress'

export async function readCloud(userId: string): Promise<SyncSnapshot> {
  if (!account) throw new Error('Cloud sync is unavailable.')
  const { data, error } = await account.from(PILOT_TABLE).select('revision,data').eq('user_id', userId).maybeSingle()
  if (error) throw new Error('Could not load account progress.')
  return decodeSnapshot(data)
}

export async function writeCloud(userId: string, expected: number, data: PilotData): Promise<SyncSnapshot> {
  if (!account || new TextEncoder().encode(JSON.stringify(data)).length > PILOT_STORE_LIMIT) {
    throw new Error('Progress exceeds the cloud storage limit or sync is unavailable.')
  }
  const table = account.from(PILOT_TABLE)
  const request = expected === 0
    ? table.insert({ user_id: userId, revision: 1, data })
    : table.update({ revision: expected + 1, data }).eq('user_id', userId).eq('revision', expected)
  const { data: saved, error } = await request.select('revision,data').maybeSingle()
  if (error?.code === '23505' || (!error && !saved)) throw new Error('Progress changed on another device. Refresh and review the latest saved result before checking your code again.')
  if (error) throw new Error('Could not sync. Your code is still in the editor. Copy it before leaving this page.')
  return decodeSnapshot(saved)
}
