import domainsJson from './domains.json'
import challengesJson from './challenges.json'
import type { Challenge, Domain, Level } from '../types'

export const domains = domainsJson as Domain[]
export const challenges = challengesJson as Challenge[]

export const getDomain = (id: string | undefined) => domains.find((d) => d.id === id)
export const getChallenge = (id: string | undefined) => challenges.find((c) => c.id === id)

export function getSubskill(domainId: string, subskillId: string) {
  return getDomain(domainId)?.subskills.find((s) => s.id === subskillId)
}

export function challengesFor(opts: { domainId?: string; subskillId?: string; level?: Level }) {
  return challenges.filter(
    (c) =>
      (!opts.domainId || c.domainId === opts.domainId) &&
      (!opts.subskillId || c.subskillId === opts.subskillId) &&
      (!opts.level || c.level === opts.level),
  )
}
