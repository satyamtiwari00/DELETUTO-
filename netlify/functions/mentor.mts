import { boundedBody, handleServerMentor } from '../../api/_lib/mentorAccess.js'

// Netlify provides this runtime global to deployed functions.
declare const Netlify: { env: { get(name: string): string | undefined } }

// The NVIDIA key remains on the server and is never returned to the browser.
export default async (request: Request, context: { ip?: string }) => {
  try {
    const body = request.method === 'POST' ? await boundedBody(request) : undefined
    if (body === null) return Response.json({ error: 'too_large', message: 'Request body is too large.' }, { status: 413, headers: { 'Cache-Control': 'no-store' } })
    const result = await handleServerMentor({
      method: request.method,
      body,
      ip: context.ip || 'unknown',
      env: {
        VITE_DOLOOP_SUPABASE_URL: Netlify.env.get('VITE_DOLOOP_SUPABASE_URL'),
        VITE_DOLOOP_SUPABASE_PUBLISHABLE_KEY: Netlify.env.get('VITE_DOLOOP_SUPABASE_PUBLISHABLE_KEY'),
        NVIDIA_NIM_API_KEY: Netlify.env.get('NVIDIA_NIM_API_KEY'),
        NVIDIA_NIM_BASE_URL: Netlify.env.get('NVIDIA_NIM_BASE_URL'),
        NVIDIA_NIM_MODEL: Netlify.env.get('NVIDIA_NIM_MODEL'),
      },
    }, request.headers.get('authorization'))
    return Response.json(result.body, { status: result.status, headers: { 'Cache-Control': 'no-store', ...result.headers } })
  } catch {
    return Response.json({ error: 'internal', message: 'Unexpected server error.' }, { status: 500, headers: { 'Cache-Control': 'no-store' } })
  }
}

export const config = { path: '/api/mentor' }
