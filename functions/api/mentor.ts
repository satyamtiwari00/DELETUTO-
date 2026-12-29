import { withMentorImage, handleMentor, LIMITS, UpstreamError, type HandlerResult, type UpstreamProvider } from '../../api/_lib/mentorCore'

const MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast'
const VOICE_MODEL = '@cf/google/gemma-4-26b-a4b-it'

type AiBinding = {
  run(model: string, input: {
    messages: ReturnType<typeof withMentorImage>
    response_format?: { type: string; json_schema: Record<string, unknown> }
    max_tokens?: number
    max_completion_tokens?: number
    chat_template_kwargs?: { enable_thinking: boolean }
    temperature: number
    stream: false
  }): Promise<unknown>
}

export type LimitDatabase = {
  prepare(sql: string): {
    bind(...values: (number | string)[]): {
      first(): Promise<unknown>
      run(): Promise<unknown>
    }
  }
}

// One IPv6 subscriber usually controls a whole /64, so count the network, not the address.
export function clientKey(ip: string) {
  if (!ip.includes(':')) return ip
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i)
  if (mapped) return mapped[1]
  const [head, tail] = ip.toLowerCase().split('::')
  const left = head ? head.split(':') : []
  const right = tail ? tail.split(':') : []
  const groups = tail === undefined ? left : [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right]
  return groups.slice(0, 4).map(g => g.replace(/^0+(?=.)/, '')).join(':') + '::/64'
}

// window_id is stored in five-minute units so one cleanup rule covers hourly and daily rows.
const UNIT_MS = 5 * 60_000

async function digestKey(label: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(label))
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('')
}

// Store the instant the bucket will be full again in hits, using a distinct
// namespace from counters. Each token spent adds one refill interval. Idle
// time pays down the debt continuously, including across hour/day boundaries.
export async function takeToken(db: LimitDatabase, scope: 'account' | 'network', identity: string, now = Date.now()) {
  const capacity = scope === 'account' ? 3 : 30
  const interval = scope === 'account' ? 20_000 : 1000
  const key = await digestKey('token:v1:' + scope + ':' + identity)
  const allowance = (capacity - 1) * interval
  const expiry = Math.ceil((now + capacity * interval) / UNIT_MS)
  // The predicate and debit are a single write across all Pages instances.
  const granted = await db.prepare(`INSERT INTO mentor_limits(bucket,window_id,hits) VALUES(?,?,?)
    ON CONFLICT(bucket) DO UPDATE SET hits=max(hits,?)+?,window_id=excluded.window_id
    WHERE hits <= ? RETURNING hits`)
    .bind(key, expiry, now + interval, now, interval, now + allowance).first()
  if (granted) return 0
  // Only used for Retry-After. This read cannot authorize a request.
  const row = await db.prepare('SELECT hits FROM mentor_limits WHERE bucket=?').bind(key).first() as { hits: number } | null
  return row ? Math.max(1, Math.ceil((row.hits - allowance - now) / 1000)) : 1
}

async function takeSlot(db: LimitDatabase, label: string, windowId: number, max: number) {
  if (max < 1) return false // 0 switches the live mentor off.
  const key = await digestKey(label)
  return Boolean(await db.prepare(`INSERT INTO mentor_limits(bucket,window_id,hits) VALUES(?,?,1)
    ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 WHERE hits < ?
    RETURNING hits`).bind(key, windowId, max).first())
}

// Preserve the hourly ceiling independently for each verified learner.
// The time component prevents linking the same bucket across windows.
export async function reserveSlot(db: LimitDatabase, ip: string, now = Date.now(), accountId?: string) {
  const hour = Math.floor(now / LIMITS.rateWindowMs)
  if (!accountId) await cleanup(db, now)
  const ok = await takeSlot(db, hour + ':' + (accountId ? 'account:' + accountId : clientKey(ip)), hour * 12, LIMITS.rateMax)
  return ok ? 0 : Math.ceil(((hour + 1) * LIMITS.rateWindowMs - now) / 1000)
}

async function cleanup(db: LimitDatabase, now: number) {
  await db.prepare('DELETE FROM mentor_limits WHERE window_id < ?').bind((Math.floor(now / LIMITS.rateWindowMs) - 1) * 12).run()
}

export const DAILY = { perClient: 40, perAccount: 30, total: 300 }
const limit = (value: string | undefined, fallback: number) => /^(?:0|[1-9]\d{0,6})$/.test(value ?? '') ? Number(value) : fallback

// Daily ceilings are taken only when a request is about to use the AI allowance,
// so invalid requests cannot use up the shared total.
export async function reserveDay(db: LimitDatabase, ip: string, env: { MENTOR_IP_DAILY_MAX?: string; MENTOR_ACCOUNT_DAILY_MAX?: string; MENTOR_DAILY_MAX?: string }, now = Date.now(), accountId?: string): Promise<HandlerResult | null> {
  const day = Math.floor(now / 86_400_000)
  const end = (day + 1) * 86_400_000
  const windowId = Math.floor(end / UNIT_MS)
  const ok = (!accountId || await takeSlot(db, 'account:' + day + ':' + accountId, windowId, limit(env.MENTOR_ACCOUNT_DAILY_MAX, DAILY.perAccount))) &&
    ((accountId && env.MENTOR_IP_DAILY_MAX === undefined) || await takeSlot(db, 'day:' + day + ':' + clientKey(ip), windowId, limit(env.MENTOR_IP_DAILY_MAX, DAILY.perClient))) &&
    await takeSlot(db, 'day:' + day + ':all', windowId, limit(env.MENTOR_DAILY_MAX, DAILY.total))
  return ok ? null : {
    status: 429,
    body: { error: 'daily_quota', message: 'The daily AI limit has been reached. Use demo mode or try again tomorrow.' },
    headers: { 'Retry-After': String(Math.ceil((end - now) / 1000)) },
  }
}

type Context = {
  request: Request
  env: { MENTOR_LIMITS?: LimitDatabase; MENTOR_IP_DAILY_MAX?: string; MENTOR_ACCOUNT_DAILY_MAX?: string; MENTOR_DAILY_MAX?: string; VITE_DOLOOP_SUPABASE_URL?: string; VITE_DOLOOP_SUPABASE_PUBLISHABLE_KEY?: string; AI?: AiBinding; NVIDIA_NIM_API_KEY?: string; NVIDIA_NIM_BASE_URL?: string; NVIDIA_NIM_MODEL?: string }
}

// Validate the session against the configured Supabase project, not a client-provided ID.
export async function verifyLearner(request: Request, env: Context['env']): Promise<{id: string} | HandlerResult> {
  const deny = (status: number, error: string, message: string): HandlerResult => ({status, body: {error, message}})
  const token = request.headers.get('Authorization')
  const login = () => deny(401, 'login_required', 'Sign in with Google to use the live mentor.')
  const unavailable = () => deny(503, 'unavailable', 'The live mentor is temporarily unavailable.')
  if (!token || !/^Bearer [a-zA-Z0-9_.-]{20,8192}$/.test(token)) return login()
  const host = env.VITE_DOLOOP_SUPABASE_URL?.replace(/\/$/, '')
  const key = env.VITE_DOLOOP_SUPABASE_PUBLISHABLE_KEY
  if (!host || !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(host) || !key?.startsWith('sb_publishable_')) return unavailable()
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

function createCloudflareProvider(ai: AiBinding): UpstreamProvider {
  return {
    id: 'cloudflare-workers-ai',
    async complete({ messages, maxTokens, temperature, signal, image }) {
      const timeout = () => new UpstreamError(504, 'timeout')
      if (signal.aborted) throw timeout()
      let abort: () => void = () => {}
      const deadline = new Promise<never>((_, reject) => {
        abort = () => reject(timeout())
        signal.addEventListener('abort', abort, { once: true })
      })
      try {
        const review = maxTokens === 32
        const voice = !image && maxTokens === 150
        const runModel = async (model: string) => {
          try {
            const result = await Promise.race([ai.run(model, {
              messages: withMentorImage(messages, image),
              ...(review ? { response_format: {
                type: 'json_schema',
                json_schema: {
                  type: 'object', properties: { allow: { type: 'boolean' } },
                  required: ['allow'], additionalProperties: false,
                },
              } } : {}),
              ...(model === VOICE_MODEL
                ? { max_completion_tokens: 150, chat_template_kwargs: { enable_thinking: false } }
                : { max_tokens: Math.min(maxTokens, maxTokens > 1024 ? 1100 : 500) }),
              temperature,
              stream: false,
            }), deadline])
            const data = result as { response?: unknown; choices?: { message?: { content?: unknown } }[] } | null
            const response = data?.response ?? data?.choices?.[0]?.message?.content
            // Workers AI accepts parsed JSON for safety and evaluation but never speak a reasoning-only result.
            if (!voice && response && typeof response === 'object') return { text: JSON.stringify(response), model }
            const text = typeof response === 'string' ? response.replace(/<think>[\s\S]*?<\/think>/gi, '').trim() : ''
            if (!text) throw new UpstreamError(502, 'bad_reply')
            return { text, model }
          } catch (error) {
            if (error instanceof UpstreamError) throw error
            const problem = error as { status?: number; code?: number | string; message?: string } | null
            const message = typeof problem?.message === 'string' ? problem.message : ''
            if (String(problem?.code) === '3036' || /\b3036\b/.test(message)) throw new UpstreamError(429, 'quota')
            if (problem?.status === 429 || /\b(?:429|3040)\b/.test(message)) throw new UpstreamError(429, 'rate')
            if (problem?.status === 401 || problem?.status === 403) throw new UpstreamError(502, 'auth')
            throw new UpstreamError(502, 'server')
          }
        }
        const model = image ? '@cf/meta/llama-4-scout-17b-16e-instruct' : voice ? VOICE_MODEL : MODEL
        try { return await runModel(model) }
        catch (error) {
          // One bounded fallback only for the reply model; never retry quota, rate, auth or safety review failures.
          if (!voice || signal.aborted || !(error instanceof UpstreamError) || !['bad_reply','server'].includes(error.kind)) throw error
          console.warn('mentor_voice_fallback', error.kind)
          return await runModel(MODEL)
        }
      } finally {
        signal.removeEventListener('abort', abort)
      }
    },
  }
}

async function boundedBody(request: Request) {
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

export async function onRequest(context: Context & {waitUntil?: (work: Promise<unknown>) => void}) {
  const response = await serve(context)
  const db = context.env.MENTOR_LIMITS
  if (context.request.method === 'POST' && db && context.waitUntil) {
    const status = response.status
    const quota = status === 429 && ((await response.clone().json().catch(() => null)) as {error?:string}|null)?.error === 'daily_quota'
    const field = quota ? 'quota' : status === 429 ? 'limited' : status >= 500 ? 'errors' : status >= 400 ? 'rejected' : 'replies'
    context.waitUntil(db.prepare(`INSERT INTO mentor_daily(day,${field}) VALUES(date('now'),?) ON CONFLICT(day) DO UPDATE SET ${field}=${field}+1`).bind(1).run().catch(() => console.warn('metric_unavailable')))
  }
  return response
}

async function serve({ request, env }: Context) {
  const headers = {
    'Cache-Control': 'no-store',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Referrer-Policy': 'no-referrer',
    'Strict-Transport-Security': 'max-age=31536000',
  }
  try {
    // Browsers send Origin on cross-site POSTs. Stops other websites spending the AI allowance.
    const origin = request.headers.get('Origin')
    if (request.method === 'POST' && (origin !== new URL(request.url).origin || (request.headers.get('Sec-Fetch-Site') ?? 'same-origin') !== 'same-origin')) {
      return Response.json({ error: 'forbidden', message: 'Requests from other sites are not allowed.' }, { status: 403, headers })
    }
    if (request.method === 'POST' && request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      return Response.json({ error: 'invalid_request', message: 'Send JSON.' }, { status: 415, headers })
    }
    const body = request.method === 'POST' ? await boundedBody(request) : undefined
    if (body === null) return Response.json({ error: 'too_large', message: 'Request body is too large.' }, { status: 413, headers })
    if (request.method === 'POST' && (env.MENTOR_LIMITS || env.VITE_DOLOOP_SUPABASE_URL || new URL(request.url).hostname.endsWith('.pages.dev'))) {
      try {
        if (!env.MENTOR_LIMITS || !request.headers.get('CF-Connecting-IP')) throw new Error('Missing limiter')
        const now = Date.now()
        await cleanup(env.MENTOR_LIMITS, now)
        const wait = await takeToken(env.MENTOR_LIMITS, 'network', clientKey(request.headers.get('CF-Connecting-IP')!), now)
        if (wait) return Response.json({ error: 'rate_limited', message: 'Too many requests. Please retry later.' },
          { status: 429, headers: { ...headers, 'Retry-After': String(wait) } })
      } catch {
        console.warn('mentor_limit_unavailable')
        return Response.json({ error: 'unavailable', message: 'Please retry in a minute.' },
          { status: 503, headers: { ...headers, 'Retry-After': '60' } })
      }
    }
    const provider = typeof env.AI?.run === 'function' ? createCloudflareProvider(env.AI) : undefined
    const db = env.MENTOR_LIMITS
    const result = await handleMentor({
      provider,
      // D1 replaces the development process-local IP counter on Pages.
      limiter: db ? { check: () => ({ ok: true }) } : undefined,
      reserve: db ? async () => {
        const learner = await verifyLearner(request, env)
        if ('status' in learner) return learner
        try {
          const now = Date.now()
          const ip = request.headers.get('CF-Connecting-IP')!
          const wait = await takeToken(db, 'account', learner.id, now) || await reserveSlot(db, ip, now, learner.id)
          if (wait) return {
            status: 429, headers: { 'Retry-After': String(wait) },
            body: { error: 'rate_limited', message: 'Please wait before asking again.' },
          }
          return await reserveDay(db, ip, env, now, learner.id)
        }
        catch { return {status: 503, body: {error: 'unavailable', message: 'Please retry in a minute.'}} }
      } : undefined,
      method: request.method,
      body,
      ip: request.headers.get('CF-Connecting-IP') ?? 'unknown',
      env: {
        NVIDIA_NIM_API_KEY: env.NVIDIA_NIM_API_KEY,
        NVIDIA_NIM_BASE_URL: env.NVIDIA_NIM_BASE_URL,
        NVIDIA_NIM_MODEL: env.NVIDIA_NIM_MODEL,
      },
    })
    if (result.status === 429 || result.status >= 500) {
      console.warn('mentor_response', result.status)
    }
    return Response.json(result.body, { status: result.status, headers: { ...headers, ...result.headers } })
  } catch {
    return Response.json({ error: 'internal', message: 'Unexpected server error.' }, { status: 500, headers })
  }
}
