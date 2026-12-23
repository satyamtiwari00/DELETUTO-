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
  env: { AI?: AiBinding; NVIDIA_NIM_API_KEY?: string; NVIDIA_NIM_BASE_URL?: string; NVIDIA_NIM_MODEL?: string }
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
