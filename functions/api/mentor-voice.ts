import { redact } from '../../api/_lib/mentorCore'
import { clientKey, reserveDay, reserveSlot, takeToken, verifyLearner, type LimitDatabase } from './mentor'

const MAX_BYTES = 44 + 16000 * 2 * 20
type Env = {
  MENTOR_LIMITS?: LimitDatabase
  MENTOR_IP_DAILY_MAX?: string
  MENTOR_ACCOUNT_DAILY_MAX?: string
  MENTOR_DAILY_MAX?: string
  VITE_DOLOOP_SUPABASE_URL?: string
  VITE_DOLOOP_SUPABASE_PUBLISHABLE_KEY?: string
  AI?: { run(model: string, input: { audio: string; task: string; vad_filter: boolean }): Promise<unknown> }
}
const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Cross-Origin-Resource-Policy': 'same-origin' }
function error(status: number, code: string, message: string, wait?: number) {
  return Response.json({ error: code, message }, { status, headers: { ...headers, ...(wait ? { 'Retry-After': String(wait) } : {}) } })
}

/** Only the app's fixed, mono 16kHz PCM format; duration is derived from actual bytes, not user claims. */
export function validVoiceWav(bytes: Uint8Array) {
  if (bytes.length < 46 || bytes.length > MAX_BYTES || bytes.length % 2 !== 0) return false
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const four = (at: number) => String.fromCharCode(...bytes.subarray(at, at + 4))
  return four(0) === 'RIFF' && v.getUint32(4, true) === bytes.length - 8 && four(8) === 'WAVE' &&
    four(12) === 'fmt ' && v.getUint32(16, true) === 16 && v.getUint16(20, true) === 1 &&
    v.getUint16(22, true) === 1 && v.getUint32(24, true) === 16000 && v.getUint32(28, true) === 32000 &&
    v.getUint16(32, true) === 2 && v.getUint16(34, true) === 16 && four(36) === 'data' &&
    v.getUint32(40, true) === bytes.length - 44
}

async function readAudio(request: Request) {
  if (Number(request.headers.get('content-length') || 0) > MAX_BYTES || !request.body) return null
  const reader = request.body.getReader()
  const out = new Uint8Array(MAX_BYTES)
  let size = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) return out.subarray(0, size)
      if (size + value.length > MAX_BYTES) { await reader.cancel(); return null }
      out.set(value, size); size += value.length
    }
  } finally { reader.releaseLock() }
}

export async function onRequest({ request, env }: { request: Request; env: Env }) {
  if (request.method !== 'POST') return error(405, 'invalid_request', 'Use POST.')
  if (request.headers.get('Origin') !== new URL(request.url).origin ||
      (request.headers.get('Sec-Fetch-Site') ?? 'same-origin') !== 'same-origin') return error(403, 'forbidden', 'Requests from other sites are not allowed.')
  if (request.headers.get('Content-Type') !== 'audio/wav') return error(415, 'invalid_request', 'Audio must be WAV.')
  const db = env.MENTOR_LIMITS
  const ip = request.headers.get('CF-Connecting-IP')
  if (!db || !env.AI || !ip) return error(503, 'unavailable', 'Voice mentor is temporarily unavailable.')
  try {
    const networkWait = await takeToken(db, 'network', clientKey(ip))
    if (networkWait) return error(429, 'rate_limited', 'Please wait before speaking again.', networkWait)
    const learner = await verifyLearner(request, { VITE_DOLOOP_SUPABASE_URL: env.VITE_DOLOOP_SUPABASE_URL, VITE_DOLOOP_SUPABASE_PUBLISHABLE_KEY: env.VITE_DOLOOP_SUPABASE_PUBLISHABLE_KEY })
    if ('status' in learner) return Response.json(learner.body, { status: learner.status, headers })
    const audio = await readAudio(request)
    if (!audio || !validVoiceWav(audio)) return error(400, 'invalid_request', 'Record up to 20 seconds of voice.')
    const now = Date.now()
    const wait = await takeToken(db, 'account', learner.id, now) || await reserveSlot(db, ip, now, learner.id)
    if (wait) return error(429, 'rate_limited', 'Please wait before speaking again.', wait)
    const refused = await reserveDay(db, ip, env, now, learner.id)
    if (refused) return Response.json(refused.body, { status: refused.status, headers: { ...headers, ...refused.headers } })
    if (request.signal.aborted) return error(400, 'invalid_request', 'Recording cancelled.')
    let binary = ''
    for (let i = 0; i < audio.length; i += 8192) binary += String.fromCharCode(...audio.subarray(i, i + 8192))
    const result = await env.AI.run('@cf/openai/whisper-large-v3-turbo', { audio: btoa(binary), task: 'transcribe', vad_filter: true }) as { text?: unknown }
    const text = typeof result?.text === 'string' ? redact(result.text.trim()).slice(0, 2000) : ''
    if (!text) return error(422, 'invalid_request', 'No speech recognised. Try speaking closer to the microphone.')
    return Response.json({ text }, { headers })
  } catch (e) {
    if (/\b3036\b/.test(String(e))) return error(429, 'daily_quota', 'The daily AI limit is reached.')
    return error(503, 'unavailable', 'Voice transcription is temporarily unavailable.')
  }
}
