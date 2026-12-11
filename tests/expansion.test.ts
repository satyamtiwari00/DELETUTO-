import { describe, expect, it } from 'vitest'
import { challenges, challengesFor, domains, getChallenge, getSubskill } from '../src/data'

const added = [
  [
    "library-turnout-chart",
    "data",
    "data-visualisation",
    "Beginner"
  ],
  [
    "accessible-event-notice",
    "creative",
    "design-accessibility",
    "Beginner"
  ],
  [
    "club-room-decision-memo",
    "communication",
    "decision-memos",
    "Beginner"
  ],
  [
    "checklist-qa-pass",
    "software",
    "product-qa",
    "Intermediate"
  ],
  [
    "school-pop-up-break-even",
    "business",
    "unit-economics",
    "Beginner"
  ],
  [
    "paper-drop-uncertainty",
    "science",
    "measurement-uncertainty",
    "Intermediate"
  ],
  [
    "library-spreadsheet-planning",
    "data",
    "spreadsheet-analysis",
    "Intermediate"
  ],
  [
    "six-frame-club-story",
    "creative",
    "storytelling",
    "Beginner"
  ]
] as const

describe('expanded practical challenge catalog', () => {
  it.each(added)('%s is discoverable in the intended subskill and difficulty', (id, domainId, subskillId, level) => {
    const challenge = getChallenge(id)
    expect(challenge).toBeDefined()
    expect(getSubskill(domainId, subskillId)).toBeDefined()
    expect(challengesFor({ domainId, subskillId, level })).toContain(challenge)
    expect(challengesFor({ domainId, subskillId, level: level === 'Beginner' ? 'Intermediate' : 'Beginner' })).not.toContain(challenge)
  })

  it('gives every new project a practical brief, deliverables, three hints and a complete rubric', () => {
    for (const [id] of added) {
      const c = getChallenge(id)!
      expect(c.steps.length).toBeGreaterThanOrEqual(3)
      expect(c.deliverables.length).toBeGreaterThanOrEqual(2)
      expect(new Set(c.steps.map(s => s.id)).size).toBe(c.steps.length)
      expect(c.hints).toHaveLength(3)
      expect(c.criteria.reduce((sum, criterion) => sum + criterion.weight, 0)).toBe(100)
      expect([...c.hints, ...c.steps.map(s => s.detail), ...c.deliverables.map(d => d.detail)].every(s => s.length > 20)).toBe(true)
    }
  })

  it('keeps all challenge and subskill IDs globally unique', () => {
    const skillIds = domains.flatMap(domain => domain.subskills.map(s => s.id))
    expect(new Set(skillIds).size).toBe(skillIds.length)
    expect(new Set(challenges.map(challenge => challenge.id)).size).toBe(challenges.length)
  })
})
