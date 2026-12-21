import { handleMentor, LIMITS } from '../../api/_lib/mentorCore'

type Context = {
  request: Request
  env: { NVIDIA_NIM_API_KEY?: string; NVIDIA_NIM_BASE_URL?: string; NVIDIA_NIM_MODEL?: string }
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
    const body = request.method === 'POST' ? await boundedBody(request) : undefined
    if (body === null) return Response.json({ error: 'too_large', message: 'Request body is too large.' }, { status: 413, headers })
    const result = await handleMentor({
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

