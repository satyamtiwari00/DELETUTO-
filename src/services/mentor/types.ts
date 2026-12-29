import type { ChatMessage, Challenge, Language, MentorMode } from '../../types'

export interface MentorRequestInput {
  mode: MentorMode
  language: Language
  hintLevel: 1 | 2 | 3
  image?: string
  history: ChatMessage[]
  challenge?: Challenge
}

export interface MentorReply {
  reply: string
  source: 'live' | 'demo'
  model?: string
}

export type MentorErrorCode =
  | 'not_configured'
  | 'rate_limited'
  | 'daily_quota'
  | 'login_required'
  | 'account_restricted'
  | 'blocked'
  | 'invalid_request'
  | 'timeout'
  | 'unavailable'
  | 'upstream'
  | 'network'
  | 'aborted'

export class MentorError extends Error {
  code: MentorErrorCode
  retryAfter?: number
  constructor(code: MentorErrorCode, message: string, retryAfter?: number) {
    super(message)
    this.code = code
    this.retryAfter = retryAfter
  }
}

/** Anything that can answer a mentor request. Swap implementations without touching the UI. */
export interface MentorProvider {
  id: 'server' | 'demo'
  send(input: MentorRequestInput, signal?: AbortSignal): Promise<MentorReply>
}


// Keep provider, server and endpoint diagnostics out of learner-facing errors.
export function mentorFeedbackMessage(code: MentorErrorCode): string {
  switch (code) {
    case 'not_configured':
    case 'unavailable': return 'The mentor is temporarily unavailable. You can keep working without it.'
    case 'login_required': return 'Sign in with Google to use the live mentor, or use demo mode.'
    case 'account_restricted': return 'This account cannot use the live mentor. You can keep practicing in demo mode.'
    case 'network': return 'Check your internet connection and try again.'
    case 'daily_quota': return 'The daily AI limit was reached. Try demo mode or come back tomorrow.'
    case 'rate_limited': return 'Too many requests. Wait a moment and try again.'
    case 'timeout': return 'That took too long. Try again in a moment.'
    case 'blocked': return 'The safety check could not approve this message or reply. Try rephrasing your learning question without private details.'
    case 'invalid_request': return 'Try again with a shorter message.'
    case 'aborted': return 'Request cancelled.'
    default: return 'Something went wrong. Try again in a moment.'
  }
}
