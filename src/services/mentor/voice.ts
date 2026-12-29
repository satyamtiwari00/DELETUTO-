import { doloopAuth } from '../doloopAuth'
import { MentorError, type MentorErrorCode } from './types'
import { encodeVoiceWav } from './voiceWav'

export type WorkspaceContext = { title: string; html: string; css: string; checks: string[] }
export function workspaceContext(title: string, source?: { html: string; css: string }, checks: string[] = []): WorkspaceContext {
  return { title: title.slice(0, 160), html: (source?.html ?? '').slice(0, 2400), css: (source?.css ?? '').slice(0, 2400), checks: checks.slice(0, 6).map(s => s.slice(0, 160)) }
}

export async function toVoiceWav(blob: Blob) {
  const audio = new AudioContext()
  try {
    const decoded = await audio.decodeAudioData(await blob.arrayBuffer())
    return encodeVoiceWav(decoded.getChannelData(0), decoded.sampleRate)
  } finally { await audio.close() }
}

export async function transcribeVoice(audio: ArrayBuffer, signal: AbortSignal) {
  const token = (await doloopAuth?.auth.getSession())?.data.session?.access_token
  if (!token) throw new MentorError('login_required', 'Sign in first.')
  const res = await fetch('/api/mentor-voice', { method: 'POST', headers: { 'Content-Type': 'audio/wav', Authorization: 'Bearer ' + token }, body: audio, signal })
  const data = await res.json().catch(() => ({})) as {text?: string; error?: MentorErrorCode; message?: string}
  if (!res.ok || !data.text) throw new MentorError(data.error ?? 'unavailable', data.message ?? 'Voice transcription unavailable.', Number(res.headers.get('Retry-After')) || undefined)
  return data.text
}
