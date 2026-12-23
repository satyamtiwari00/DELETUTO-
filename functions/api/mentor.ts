import { handleMentor, LIMITS, UpstreamError, type UpstreamProvider } from '../../api/_lib/mentorCore'

const MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast'

type AiBinding = {
  run(model: string, input: {
    messages: Parameters<UpstreamProvider['complete']>[0]['messages']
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

// Each POST takes one atomic slot shared across Pages instances.
// The time component prevents linking the same bucket across windows.
export async function reserveSlot(db: LimitDatabase, ip: string, now = Date.now()) {
  // Store hours in the original five-minute units for cleanup across releases.
  const windowId = Math.floor(now / LIMITS.rateWindowMs)
  const bytes = new TextEncoder().encode(windowId + ':' + ip)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  const key = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('')
  await db.prepare('DELETE FROM mentor_limits WHERE window_id < ?').bind((windowId - 1) * 12).run()
  const slot = await db.prepare(`INSERT INTO mentor_limits(bucket,window_id,hits) VALUES(?,?,1)
    ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 WHERE hits < ?
    RETURNING hits`).bind(key, windowId * 12, LIMITS.rateMax).first()
  return slot ? 0 : Math.ceil(((windowId + 1) * LIMITS.rateWindowMs - now) / 1000)
}

type Context = {
  request: Request
  env: { MENTOR_LIMITS?: LimitDatabase; AI?: AiBinding; NVIDIA_NIM_API_KEY?: string; NVIDIA_NIM_BASE_URL?: string; NVIDIA_NIM_MODEL?: string }
}

function createCloudflareProvider(ai: AiBinding): UpstreamProvider {
  return {
    id: 'cloudflare-workers-ai',
    async complete({ messages, maxTokens, temperature, signal }) {
      const timeout = () => new UpstreamError(504, 'timeout')
      if (signal.aborted) throw timeout()
      let abort: () => void = () => {}
      const deadline = new Promise<never>((_, reject) => {
        abort = () => reject(timeout())
        signal.addEventListener('abort', abort, { once: true })
      })
      try {
        const review = maxTokens === 32
        const result = await Promise.race([ai.run(MODEL, {
          messages,
          ...(review ? { response_format: {
            type: 'json_schema',
            json_schema: {
              type: 'object', properties: { allow: { type: 'boolean' } },
              required: ['allow'], additionalProperties: false,
            },
          } } : {}),
          max_tokens: Math.min(maxTokens, maxTokens > 1024 ? 1100 : 500),
          temperature,
          stream: false,
        }), deadline])
        const data = result as { response?: unknown; choices?: { message?: { content?: unknown } }[] } | null
        const response = data?.response ?? data?.choices?.[0]?.message?.content
        // Workers AI can return a parsed JSON object in structured mode.
        if (review && response && typeof response === 'object' && !Array.isArray(response)) {
          return { text: JSON.stringify(response), model: MODEL }
        }
        const text = typeof response === 'string' ? response.replace(/<think>[\s\S]*?<\/think>/gi, '').trim() : ''
        if (!text) throw new UpstreamError(502, 'bad_reply')
        return { text, model: MODEL }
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
    if (request.method === 'POST' && (env.MENTOR_LIMITS || new URL(request.url).hostname.endsWith('.pages.dev'))) {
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
    const provider = typeof env.AI?.run === 'function' ? createCloudflareProvider(env.AI) : undefined
    const result = await handleMentor({
      provider,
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
