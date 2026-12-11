import { describe, expect, it } from 'vitest'
import { challenges } from '../src/data'
import { evaluateRules, parseAiEvaluation } from '../src/lib/evaluation'
import type { Submission } from '../src/types'

const ch = challenges[0]
const longText = Array.from({ length: 70 }, (_, i) => `word${i}`).join(' ')

const make = (over: Partial<Submission> = {}): Submission => ({
  id: 's', version: 1, url: 'https://example.com', explanation: longText, evidence: '',
  aiUse: { used: false, tools: '', how: '' },
  deliverablesDone: ch.deliverables.map((d) => d.id),
  selfScores: Object.fromEntries(ch.criteria.map((c) => [c.id, 4])),
  submittedAt: new Date().toISOString(), ...over,
})

describe('seed data', () => {
  it('has valid challenges', () => {
    expect(challenges.length).toBeGreaterThanOrEqual(3)
    for (const c of challenges) {
      expect(c.criteria.reduce((s, r) => s + r.weight, 0)).toBe(100)
      expect(c.hints.length).toBeLessThanOrEqual(3)
      expect(c.hints.every(hint => hint.trim().length > 0)).toBe(true)
    }
  })
})

describe('evaluateRules', () => {
  it('passes a complete, well-evidenced submission', () => {
    const r = evaluateRules(ch, make())
    expect(r.percent).toBe(100)
    expect(r.passed).toBe(true)
  })
  it('caps inflated self-scores when deliverables are missing', () => {
    const r = evaluateRules(ch, make({ deliverablesDone: [], url: '', evidence: '' }))
    expect(r.criteria.every((c) => c.score <= 2)).toBe(true)
    expect(r.gaps.length).toBeGreaterThan(0)
    expect(r.passed).toBe(false)
  })
  it('flags a short explanation', () => {
    const r = evaluateRules(ch, make({ explanation: 'too short' }))
    expect(r.criteria.every((c) => c.score <= 3)).toBe(true)
    expect(r.gaps.join(' ')).toMatch(/Explanation is short/)
  })
})

describe('parseAiEvaluation', () => {
  const good = JSON.stringify({
    criteria: ch.criteria.map((c) => ({ id: c.id, score: 3, comment: 'ok' })),
    strengths: ['a'], gaps: ['b'], suggestions: ['c'],
  })
  it('parses fenced JSON and clamps scores', () => {
    const r = parseAiEvaluation('```json\n' + good.replace('"score":3', '"score":9') + '\n```', ch, 'm')
    expect(r.kind).toBe('ai')
    expect(r.criteria[0].score).toBe(4)
    expect(r.model).toBe('m')
  })
  it('throws when a criterion is missing or the reply is not JSON', () => {
    expect(() => parseAiEvaluation('no json here', ch)).toThrow()
    expect(() => parseAiEvaluation(JSON.stringify({ criteria: [] }), ch)).toThrow()
  })
})
