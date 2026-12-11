import { describe, expect, it } from 'vitest'
import { challenges, challengesFor, getChallenge, getSubskill } from '../src/data'

const mission = getChallenge('educational-reel-mission')!
describe('one project across several skills', () => {
  it('finds the same project through video, AI evaluation and content marketing without duplication', () => {
    for (const skill of [mission, ...mission.relatedSkills!]) {
      expect(getSubskill(skill.domainId, skill.subskillId)).toBeDefined()
      expect(challengesFor({ domainId: skill.domainId, subskillId: skill.subskillId, level: 'Intermediate' })
        .filter(c => c.id === mission.id)).toEqual([mission])
    }
    expect(challengesFor({ domainId: 'ai', subskillId: 'video-motion' })).not.toContain(mission)
    expect(challengesFor({ domainId: 'ai', level: 'Beginner' })).not.toContain(mission)
    expect(challenges.filter(c => c.id === mission.id)).toEqual([mission])
  })
  it('defines checkable work for each skill and uses the existing rubric', () => {
    expect(mission.title).toBe('Make a 30-second educational video')
    expect(mission.steps).toHaveLength(6)
    expect(mission.deliverables.map(x => x.id)).toEqual(['video', 'sources', 'plan'])
    expect(mission.criteria.reduce((total, x) => total + x.weight, 0)).toBe(100)
    expect(mission.hints).toHaveLength(3)
  })
})
