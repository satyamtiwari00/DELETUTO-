import { handleMentor, LIMITS, UpstreamError, type HandlerResult, type UpstreamProvider } from '../../api/_lib/mentorCore'

const MICRO = '@cf/ibm-granite/granite-4.0-h-micro'
const MULTILINGUAL = '@cf/google/gemma-4-26b-a4b-it'
const DAILY_NEURONS = 9000
const prices = {
  [MICRO]: { input: 1542, output: 10158 },
  [MULTILINGUAL]: { input: 9091, output: 27273 },
}

type AiBinding = {
  run(model: string, input: {
    messages: Parameters<UpstreamProvider['complete']>[0]['messages']
    chat_template_kwargs?: { enable_thinking: false }
    response_format?: { type: string; json_schema: Record<string, unknown> }
    max_tokens: number
    temperature: number
    stream: false
  }): Promise<unknown>
}

type LimitDatabase = {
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

async function takeSlot(db: LimitDatabase, label: string, windowId: number, max: number) {
  if (max < 1) return false // 0 switches the live mentor off.
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(label))
  const key = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('')
  return Boolean(await db.prepare(`INSERT INTO mentor_limits(bucket,window_id,hits) VALUES(?,?,1)
    ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 WHERE hits < ?
    RETURNING hits`).bind(key, windowId, max).first())
}

// Each POST takes one atomic slot shared across Pages instances.
// The time component prevents linking the same bucket across windows.
export async function reserveSlot(db: LimitDatabase, ip: string, now = Date.now()) {
  const hour = Math.floor(now / LIMITS.rateWindowMs)
  await db.prepare('DELETE FROM mentor_limits WHERE window_id < ?').bind((hour - 1) * 12).run()
  const ok = await takeSlot(db, hour + ':' + clientKey(ip), hour * 12, LIMITS.rateMax)
  return ok ? 0 : Math.ceil(((hour + 1) * LIMITS.rateWindowMs - now) / 1000)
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
    await takeSlot(db, 'day:' + day + ':' + clientKey(ip), windowId, limit(env.MENTOR_IP_DAILY_MAX, DAILY.perClient)) &&
    await takeSlot(db, 'day:' + day + ':all', windowId, limit(env.MENTOR_DAILY_MAX, DAILY.total))
  return ok ? null : {
    status: 429,
    body: { error: 'daily_quota', message: 'The daily AI limit has been reached. Use demo mode or try again tomorrow.' },
    headers: { 'Retry-After': String(Math.ceil((end - now) / 1000)) },
  }
}

type Context = {
  request: Request
  env: { MENTOR_LIMITS?: LimitDatabase; MENTOR_IP_DAILY_MAX?: string; MENTOR_ACCOUNT_DAILY_MAX?: string; MENTOR_DAILY_MAX?: string; VITE_DOLOOP_SUPABASE_URL?: string; VITE_DOLOOP_SUPABASE_PUBLISHABLE_KEY?: string; AI?: AiBinding }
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

// Reserve before each call, including safety reviews. Use UTF-8 bytes as a
// conservative token estimate plus template overhead. Only Workers Free gives
// an account-wide hard stop. This counter covers this D1 database only.
export async function reserveNeurons(db: LimitDatabase, units: number, now = Date.now()) {
  if (!Number.isSafeInteger(units) || units < 1 || units > DAILY_NEURONS) return false
  const day = Math.floor(now / 86_400_000)
  const expires = (day + 1) * 86_400_000 / UNIT_MS
  return Boolean(await db.prepare(`INSERT INTO mentor_limits(bucket,window_id,hits) VALUES(?,?,?)
    ON CONFLICT(bucket) DO UPDATE SET hits=hits+excluded.hits
    WHERE hits+excluded.hits <= ? RETURNING hits`)
    .bind('neurons:' + day, expires, units, DAILY_NEURONS).first())
}

function createCloudflareProvider(ai: AiBinding, db: LimitDatabase): UpstreamProvider {
  return {
    id: 'cloudflare-workers-ai',
    async complete({ messages, maxTokens, temperature, signal, task, language }) {
      const timeout = () => new UpstreamError(504, 'timeout')
      if (signal.aborted) throw timeout()
      let abort: () => void = () => {}
      const deadline = new Promise<never>((_, reject) => {
        abort = () => reject(timeout())
        signal.addEventListener('abort', abort, { once: true })
      })
      try {
        const review = task === 'review'
        // Auto can contain Romanized Hindi even when every character is ASCII.
        const basic = language === 'en' && (task === 'simple' || task === 'hint' || task === 'ask')
        const model = review || basic ? MICRO : MULTILINGUAL
        const rate = prices[model]
        const input = new TextEncoder().encode(JSON.stringify(messages)).length + 256
        const units = Math.ceil((input * rate.input + maxTokens * rate.output) / 1_000_000)
        if (!await reserveNeurons(db, units)) throw new UpstreamError(429, 'quota')
        if (signal.aborted) throw timeout()
        const result = await Promise.race([ai.run(model, {
          messages,
          ...(model === MULTILINGUAL ? { chat_template_kwargs: { enable_thinking: false as const } } : {}),
          ...(review ? { response_format: {
            type: 'json_schema',
            json_schema: {
              type: 'object', properties: { allow: { type: 'boolean' } },
              required: ['allow'], additionalProperties: false,
            },
          } } : {}),
          max_tokens: maxTokens,
          temperature,
          stream: false,
        }), deadline])
        const data = result as { response?: unknown; choices?: { message?: { content?: unknown } }[] } | null
        const response = data?.response ?? data?.choices?.[0]?.message?.content
        // Workers AI returns an already parsed object when the reply is JSON,
        // with or without structured mode. Evaluations arrive this way.
        if (response && typeof response === 'object') {
          return { text: JSON.stringify(response), model }
        }
        const text = typeof response === 'string' ? response.replace(/<think>[\s\S]*?<\/think>/gi, '').trim() : ''
        if (!text) throw new UpstreamError(502, 'bad_reply')
        return { text, model }
      } catch (error) {
        if (error instanceof UpstreamError) throw error
        const problem = error as { status?: number; code?: number | string; message?: string } | null
        const message = typeof problem?.message === 'string' ? problem.message : ''
        if (String(problem?.code) === '3036' || /\b3036\b/.test(message)) throw new UpstreamError(429, 'quota')
        if (problem?.status === 429 || /\b(?:429|3040)\b/.test(message)) throw new UpstreamError(429, 'rate')
        throw new UpstreamError(502, 'server')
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
    // Apply the same access and quota requirements on Pages and custom domains.
    if (request.method === 'GET' && (!env.MENTOR_LIMITS || !env.VITE_DOLOOP_SUPABASE_URL || !env.VITE_DOLOOP_SUPABASE_PUBLISHABLE_KEY)) {
      return Response.json({ configured: false }, { headers })
    }
    if (request.method === 'POST') {
      try {
        if (!env.MENTOR_LIMITS || !request.headers.get('CF-Connecting-IP')) throw new Error('Missing limiter')
        const wait = await reserveSlot(env.MENTOR_LIMITS, request.headers.get('CF-Connecting-IP') || 'unknown')
        if (wait) return Response.json({ error: 'rate_limited', message: 'Too many requests. Please retry later.' },
          { status: 429, headers: { ...headers, 'Retry-After': String(wait) } })
      } catch {
        console.warn('mentor_limit_unavailable')
        return Response.json({ error: 'unavailable', message: 'Please retry in a minute.' },
          { status: 503, headers: { ...headers, 'Retry-After': '60' } })
      }
    }
    const db = env.MENTOR_LIMITS
    const provider = db && typeof env.AI?.run === 'function' ? createCloudflareProvider(env.AI, db) : undefined
    const result = await handleMentor({
      provider,
      reserve: async () => {
        if (!db) return {status: 503, body: {error: 'unavailable', message: 'Please retry in a minute.'}}
        const learner = await verifyLearner(request, env)
        if ('status' in learner) return learner
        try { return await reserveDay(db, request.headers.get('CF-Connecting-IP') || 'unknown', env, Date.now(), learner.id) }
        catch { return {status: 503, body: {error: 'unavailable', message: 'Please retry in a minute.'}} }
      },
      method: request.method,
      body,
      ip: request.headers.get('CF-Connecting-IP') ?? 'unknown',
      env: {}, // Cloudflare only. Never fall back to an external API key.
    })
    if (result.status === 429 || result.status >= 500) {
      console.warn('mentor_response', result.status)
    }
    return Response.json(result.body, { status: result.status, headers: { ...headers, ...result.headers } })
  } catch {
    return Response.json({ error: 'internal', message: 'Unexpected server error.' }, { status: 500, headers })
  }
}
