import { describe, expect, it } from 'vitest'
import { getChallenge, getSubskill } from '../src/data'
import { guidedDestination, guidedTracks } from '../src/lib/guided'

describe('Guided level', () => {
  it('offers one existing beginner challenge per track, with steps, rubric and hints', () => {
    expect(new Set(guidedTracks.map(({ id }) => id)).size).toBe(3)
    for (const { id } of guidedTracks) {
      const challenge = getChallenge(id)
      expect(challenge?.level).toBe('Beginner')
      expect(getSubskill(challenge!.domainId, challenge!.subskillId)).toBeDefined()
      expect(challenge!.steps.length).toBeGreaterThanOrEqual(4)
      expect(challenge!.criteria.reduce((sum, criterion) => sum + criterion.weight, 0)).toBe(100)
      expect(challenge!.hints).toHaveLength(3)
    }
  })

  it('resumes at the correct stage without starting another submission', () => {
    const id = 'study-checklist-web'
    expect(guidedDestination(id, 'not_started').to).toBe('/challenges/' + id)
    expect(guidedDestination(id, 'in_progress').to).toBe('/workspace/' + id)
    expect(guidedDestination(id, 'submitted').to).toBe('/evaluation/' + id)
    expect(guidedDestination(id, 'revision').to).toBe('/workspace/' + id)
    expect(guidedDestination(id, 'completed').to).toBe('/portfolio/' + id)
  })
})
