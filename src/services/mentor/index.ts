import { demoProvider } from './demoProvider'
import { serverProvider } from './serverProvider'
import type { MentorProvider } from './types'

export const getMentorProvider = (demoMode: boolean): MentorProvider => (demoMode ? demoProvider : serverProvider)

export * from './types'
export { fetchMentorStatus, postMentor, challengeContext } from './serverProvider'
