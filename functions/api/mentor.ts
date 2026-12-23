import { handleMentor, LIMITS, UpstreamError, type UpstreamProvider } from '../../api/_lib/mentorCore'

const MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast'

type AiBinding = {
  run(model: string, input: {
    messages: Parameters<UpstreamProvider['complete']>[0]['messages']
    max_tokens: number
    temperature: number
    stream: false
  }): Promise<unknown>
}

type Context = {
  request: Request
  env: { AI?: AiBinding; NVIDIA_NIM_API_KEY?: string; NVIDIA_NIM_BASE_URL?: string; NVIDIA_NIM_MODEL?: string; VITE_DOLOOP_SUPABASE_URL?: string; VITE_DOLOOP_SUPABASE_PUBLISHABLE_KEY?: string }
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
        const result = await Promise.race([ai.run(MODEL, {
          messages,
          max_tokens: Math.min(maxTokens, maxTokens > 1024 ? 1100 : 500),
          temperature,
          stream: false,
        }), deadline])
        const response = (result as { response?: unknown } | null)?.response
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

// Only signed-in learners reach the AI. The database checks the token and counts the request.
async function refuseUnlessAllowed(request: Request, env: Context['env']) {
  const refuse = (status: number, error: string, message: string) => ({ status, body: { error, message } })
  const token = request.headers.get('Authorization')?.match(/^Bearer ([\w.-]+)$/)?.[1]
  const signIn = refuse(401, 'login_required', 'Sign in to use the AI mentor.')
  if (!token) return signIn
  const url = env.VITE_DOLOOP_SUPABASE_URL
  const key = env.VITE_DOLOOP_SUPABASE_PUBLISHABLE_KEY
  const unavailable = refuse(503, 'not_configured', 'The live mentor is currently unavailable.')
  if (!url || !key) return unavailable
  try {
    const res = await fetch(new URL('/rest/v1/rpc/use_mentor_quota', url), {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: '{}',
      signal: AbortSignal.timeout(8000),
    })
    if (res.status === 401 || res.status === 403) return signIn
    if (!res.ok) return unavailable
    return (await res.json()) === true ? null : refuse(429, 'daily_limit', 'You have reached today\'s AI limit.')
  } catch { return unavailable }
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

export async function onRequest({ request, env }: Context) {
  const headers = { 'Cache-Control': 'no-store' }
  try {
    // Browsers send Origin on cross-site POSTs. Stops other websites spending the AI allowance.
    const origin = request.headers.get('Origin')
    if (request.method === 'POST' && origin && origin !== new URL(request.url).origin) {
      return Response.json({ error: 'forbidden', message: 'Requests from other sites are not allowed.' }, { status: 403, headers })
    }
    const body = request.method === 'POST' ? await boundedBody(request) : undefined
    if (body === null) return Response.json({ error: 'too_large', message: 'Request body is too large.' }, { status: 413, headers })
    if (request.method === 'POST') {
      const refusal = await refuseUnlessAllowed(request, env)
      if (refusal) return Response.json(refusal.body, { status: refusal.status, headers })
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
    return Response.json(result.body, { status: result.status, headers: { ...headers, ...result.headers } })
  } catch {
    return Response.json({ error: 'internal', message: 'Unexpected server error.' }, { status: 500, headers })
  }
}

