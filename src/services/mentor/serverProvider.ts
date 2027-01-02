import type { Challenge, Domain } from '../../types'
import { doloopAuth } from '../doloopAuth'
import { getDomain } from '../../data'
import { mentorFeedbackMessage, MentorError, type MentorErrorCode, type MentorProvider, type MentorRequestInput } from './types'

const ENDPOINT = '/api/mentor'
const MAX_HISTORY = 6

export function challengeContext(c: Challenge, domain: Domain | undefined = getDomain(c.domainId)) {
  return {
    title: c.title,
    domain: domain?.name ?? c.domainId,
    level: c.level,
    objective: c.objective,
    steps: c.steps.map((s) => s.title),
    deliverables: c.deliverables.map((d) => d.label),
  }
}

const CODE_MAP: Record<string, MentorErrorCode> = {
  not_configured: 'not_configured',
  unavailable: 'unavailable',
  upstream_auth: 'unavailable',
  upstream_bad_reply: 'unavailable',
  upstream_unreachable: 'unavailable',
  upstream_error: 'unavailable',
  internal: 'unavailable',
  daily_quota: 'daily_quota',
  rate_limited: 'rate_limited',
  upstream_rate_limited: 'rate_limited',
  blocked: 'blocked',
  invalid_request: 'invalid_request',
  too_large: 'invalid_request',
  timeout: 'timeout',
  login_required: 'login_required',
  account_restricted: 'account_restricted',
}

export async function postMentor(payload: unknown, signal?: AbortSignal): Promise<{ reply: string; model?: string }> {
  let res: Response
  try {
    const token = (await doloopAuth?.auth.getSession())?.data.session?.access_token
    res = await fetch(ENDPOINT, {
      method: 'POST', redirect: 'error', cache: 'no-store',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(payload),
      signal,
    })
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw new MentorError('aborted', 'Request cancelled.')
    throw new MentorError('network', 'Could not reach the server. Check your connection and retry.')
  }

  const isJson = (res.headers.get('content-type') ?? '').includes('application/json')
  if (!isJson) {
    throw new MentorError('unavailable', mentorFeedbackMessage('unavailable'))
  }
  const data = (await res.json().catch(() => null)) as { reply?: string; model?: string; error?: string } | null
  if (res.ok && typeof data?.reply === 'string') return { reply: data.reply, model: data.model }

  const retryAfter = Number(res.headers.get('retry-after')) || undefined
  const code = data?.error && Object.hasOwn(CODE_MAP, data.error) ? CODE_MAP[data.error] : 'upstream'
  throw new MentorError(code, mentorFeedbackMessage(code), retryAfter)
}

export const serverProvider: MentorProvider = {
  id: 'server',
  async send(input: MentorRequestInput, signal) {
    const history = input.history
      .filter((m, i, all) => m.role === 'assistant' || i === all.length - 1 || all[i + 1].role === 'assistant')
      .slice(-MAX_HISTORY)
      .map(m => ({ role: m.role, content: m.content.slice(0, m.role === 'user' ? 2000 : 4000) }))
    const out = await postMentor(
      {
        mode: input.mode,
        language: input.language,
        hintLevel: input.hintLevel,
        messages: history,
        image: input.image,
        challenge: input.challenge ? challengeContext(input.challenge) : undefined,
      },
      signal,
    )
    return { reply: out.reply, source: 'live', model: out.model }
  },
}
