import { createRateLimiter, handleMentor, LIMITS, type HandleArgs, type HandlerResult } from './mentorCore.js'

type AuthEnv = {
  VITE_DOLOOP_SUPABASE_URL?: string
  VITE_DOLOOP_SUPABASE_PUBLISHABLE_KEY?: string
}

export function authConfig(env: AuthEnv) {
  const host = env.VITE_DOLOOP_SUPABASE_URL?.replace(/\/$/, '')
  const key = env.VITE_DOLOOP_SUPABASE_PUBLISHABLE_KEY
  if (!host || !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(host) || !key?.startsWith('sb_publishable_')) return null
  return { host, key }
}

// Validate the session against the configured Supabase project, not a client-provided ID.
export async function verifyLearner(token: string | null | undefined, env: AuthEnv): Promise<{id: string} | HandlerResult> {
  const deny = (status: number, error: string, message: string): HandlerResult => ({status, body: {error, message}})
  const login = () => deny(401, 'login_required', 'Sign in with Google to use the live mentor.')
  const unavailable = () => deny(503, 'unavailable', 'The live mentor is temporarily unavailable.')
  if (!token || !/^Bearer [a-zA-Z0-9_.-]{20,8192}$/.test(token)) return login()
  const config = authConfig(env)
  if (!config) return unavailable()
  const { host, key } = config
  try {
    const headers = {Authorization: token, apikey: key, 'Content-Type': 'application/json'}
    // Pages compatibility date may precede fetch_redirect_error (2026-12-22).
    // Manual redirects plus !ok below still fail closed without forwarding credentials.
    const user = await fetch(host + '/auth/v1/user', {headers, redirect: 'manual', signal: AbortSignal.timeout(6000)})
    if (user.status === 401 || user.status === 403) return login()
    if (!user.ok) return unavailable()
    const profile = await user.json() as {id?: unknown; app_metadata?: {provider?: unknown}; email_confirmed_at?: unknown}
    if (typeof profile.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(profile.id) || profile.app_metadata?.provider !== 'google' || !profile.email_confirmed_at) return login()
    const access = await fetch(host + '/rest/v1/rpc/doloop_access', {method: 'POST', body: '{}', headers, redirect: 'manual', signal: AbortSignal.timeout(6000)})
    if (access.status === 401 || access.status === 403) return login()
    if (!access.ok) return unavailable()
    const role = await access.json()
    if (role !== 'owner' && role !== 'member') return deny(403, 'account_restricted', 'This account cannot use the live mentor.')
    return {id: profile.id}
  } catch { return unavailable() }
}

export async function boundedBody(request: Request) {
  if (Number(request.headers.get('content-length') || 0) > LIMITS.maxBodyChars) return null
  if (!request.body) return ''
  const reader = request.body.getReader()
  const decoder = new TextDecoder()
  let bytes = 0
  let body = ''
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) return body + decoder.decode()
      bytes += value.byteLength
      if (bytes > LIMITS.maxBodyChars) {
        await reader.cancel().catch(() => {})
        return null
      }
      body += decoder.decode(value, { stream: true })
    }
  } finally { reader.releaseLock() }
}

// Vercel, Netlify and local preview use process-local limits. Pages uses shared D1 counters.
const accounts = createRateLimiter()

export function handleServerMentor(args: Pick<HandleArgs, 'body' | 'env' | 'method' | 'ip'>, token?: string | null) {
  if (args.method === 'GET' && !authConfig(args.env)) {
    return Promise.resolve<HandlerResult>({ status: 200, body: { configured: false } })
  }
  return handleMentor({
    ...args,
    reserve: async () => {
      const learner = await verifyLearner(token, args.env)
      if ('status' in learner) return learner
      const slot = accounts.check(learner.id)
      if (slot.ok) return null
      return {
        status: 429, headers: { 'Retry-After': String(slot.retryAfter) },
        body: { error: 'rate_limited', message: 'Please wait before asking again.' },
      }
    },
  })
}
