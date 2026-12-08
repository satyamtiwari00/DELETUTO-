import type { ChatMessage, Challenge, Language, MentorMode } from '../../types'

export interface MentorRequestInput {
  mode: MentorMode
  language: Language
  hintLevel: 1 | 2 | 3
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
