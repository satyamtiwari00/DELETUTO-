import { describe, expect, it } from 'vitest'
import { freePaths, isAvailableChallenge, isAvailableDomain } from '../src/lib/freePaths'
import { getChallenge } from '../src/data'
describe('free path availability', () => {
  it('publishes exactly three paths, with complete practical tasks and a capstone', () => {
    expect(freePaths.map(p=>p.id)).toEqual(['web','communication','design'])
    for (const path of freePaths) {
      expect(path.projects.length).toBeGreaterThanOrEqual(5)
      for (const id of path.projects) {
        const task=getChallenge(id)!
        expect(task.steps.length).toBeGreaterThan(0)
        expect(task.hints.length).toBeGreaterThanOrEqual(3)
        expect(task.deliverables.length).toBeGreaterThan(0)
        expect(task.criteria.reduce((sum,c)=>sum+c.weight,0)).toBe(100)
        expect(isAvailableChallenge(id)).toBe(true)
      }
    }
  })
  it('does not offer new applied AI, data, or media production tasks', () => {
    for(const id of ['data','ai','business','security','marketing']) expect(isAvailableDomain(id)).toBe(false)
    for(const id of ['support-triage-prompt','library-turnout-chart','educational-reel-mission']) {
      expect(isAvailableChallenge(id)).toBe(false)
      expect(getChallenge(id)).toBeDefined()
    }
  })
})
