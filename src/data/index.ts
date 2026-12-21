import domainsJson from './domains.json'
import challengesJson from './challenges.json'
import { stitchDrawer } from './stitchDrawer'
import type { Challenge, Domain, Level } from '../types'

export const domains = domainsJson as Domain[]
export const challenges = [...challengesJson as Challenge[], stitchDrawer]

export const getDomain = (id: string | undefined) => domains.find((d) => d.id === id)
export const getChallenge = (id: string | undefined) => challenges.find((c) => c.id === id)

export function getSubskill(domainId: string, subskillId: string) {
  return getDomain(domainId)?.subskills.find((s) => s.id === subskillId)
}

export function challengeMatchesSkill(c: Challenge, domainId?: string, subskillId?: string) {
  return [c, ...(c.relatedSkills ?? [])].some((skill) =>
    (!domainId || skill.domainId === domainId) && (!subskillId || skill.subskillId === subskillId),
  )
}

export function challengesFor(opts: { domainId?: string; subskillId?: string; level?: Level }) {
  return challenges.filter(
    (c) =>
      challengeMatchesSkill(c, opts.domainId, opts.subskillId) &&
      (!opts.level || c.level === opts.level),
  )
}
