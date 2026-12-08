import { useCallback, useEffect, useState } from 'react'
import { fetchMentorStatus } from '../services/mentor'

export type MentorStatus = 'checking' | 'live' | 'unconfigured' | 'unreachable'

export function useMentorStatus() {
  const [status, setStatus] = useState<MentorStatus>('checking')
  const check = useCallback(async (signal?: AbortSignal) => {
    setStatus('checking')
    const configured = await fetchMentorStatus(signal)
    if (signal?.aborted) return
    setStatus(configured === null ? 'unreachable' : configured ? 'live' : 'unconfigured')
  }, [])
  useEffect(() => {
    const c = new AbortController()
    void check(c.signal)
    return () => c.abort()
  }, [check])
  return { status, recheck: () => check() }
}
