import { handleMentor, LIMITS } from '../../api/_lib/mentorCore.js'

// Netlify provides this runtime global to deployed functions.
declare const Netlify: { env: { get(name: string): string | undefined } }

// The NVIDIA key remains on the server and is never returned to the browser.
export default async (request: Request, context: { ip?: string }) => {
  let body: string | undefined
  if (request.method === 'POST') {
    const length = Number(request.headers.get('content-length') || 0)
    if (length > LIMITS.maxBodyChars) return Response.json({ error: 'too_large', message: 'Request body is too large.' }, { status: 413 })
    body = await request.text()
    if (body.length > LIMITS.maxBodyChars) return Response.json({ error: 'too_large', message: 'Request body is too large.' }, { status: 413 })
  }
  try {
    const result = await handleMentor({
      method: request.method,
      body,
      ip: context.ip || 'unknown',
      env: {
        NVIDIA_NIM_API_KEY: Netlify.env.get('NVIDIA_NIM_API_KEY'),
        NVIDIA_NIM_BASE_URL: Netlify.env.get('NVIDIA_NIM_BASE_URL'),
        NVIDIA_NIM_MODEL: Netlify.env.get('NVIDIA_NIM_MODEL'),
      },
    })
    return Response.json(result.body, { status: result.status, headers: { 'Cache-Control': 'no-store', ...result.headers } })
  } catch {
    return Response.json({ error: 'internal', message: 'Unexpected server error.' }, { status: 500, headers: { 'Cache-Control': 'no-store' } })
  }
}

export const config = { path: '/api/mentor' }
