import { createClient } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'

const url = import.meta.env.VITE_DOLOOP_SUPABASE_URL
const key = import.meta.env.VITE_DOLOOP_SUPABASE_PUBLISHABLE_KEY

const returnKey = 'deletuto.syncReturn'
const validId = /^[a-z0-9_-]{1,100}$/i
// Capture the callback before the SDK removes its query string.
export const returningFromGoogle = typeof location !== 'undefined' && location.pathname === '/account' && new URLSearchParams(location.search).has('code')
export function returnWorkspace(workspace: string | null, callback: boolean) {
  let id = workspace
  if (callback) {
    try {
      const saved = JSON.parse(sessionStorage.getItem(returnKey) || 'null')
      if (saved?.expires > Date.now()) id = saved.id
    } catch { return null }
  }
  return typeof id === 'string' && validId.test(id) ? id : null
}

function client() {
  if (!key?.startsWith('sb_publishable_') || !url?.startsWith('https://')) return null
  try {
    const endpoint = new URL(url)
    if (endpoint.username || endpoint.password || endpoint.search || endpoint.hash || endpoint.pathname !== '/') return null
    return createClient(endpoint.origin, key, { auth: { flowType: 'pkce' } })
  } catch { return null }
}

export const doloopAuth = client()
export type AccountState = 'unavailable' | 'loading' | 'signed-out' | 'signed-in'

export function useAccountState() {
  const [status, setStatus] = useState<AccountState>(doloopAuth ? 'loading' : 'unavailable')
  useEffect(() => {
    if (!doloopAuth) return
    const { data } = doloopAuth.auth.onAuthStateChange((_event, session) => {
      setStatus(session?.user ? 'signed-in' : 'signed-out')
    })
    return () => data.subscription.unsubscribe()
  }, [])
  return status
}

export async function startGoogle(workspace: string | null = null) {
  if (!doloopAuth) return false
  try {
    sessionStorage.removeItem(returnKey)
    if (workspace && validId.test(workspace)) {
      sessionStorage.setItem(returnKey, JSON.stringify({ id: workspace, expires: Date.now() + 600000 }))
    }
    const { error } = await doloopAuth.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: new URL('/account', window.location.origin).href },
    })
    return !error
  } catch { return false }
}

export async function signOutHere() {
  if (!doloopAuth) return false
  try {
    const { error } = await doloopAuth.auth.signOut({ scope: 'local' })
    return !error
  } catch { return false }
}
