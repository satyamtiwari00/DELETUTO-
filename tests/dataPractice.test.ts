import { describe, expect, it } from 'vitest'
import { getChallenge } from '../src/data'
import { appendDataPracticeEvidence, checkDataPractice, dataPath, dataPracticeEvidence, exercises } from '../src/lib/dataPractice'

describe('data practice path', () => {
  it('links existing projects and genuinely reduces written guidance', () => {
    const projects = dataPath.map(step => getChallenge(step.id)!)
    expect(projects.map(project => project.hints.length)).toEqual([3, 1, 0])
    expect(projects.map(project => project.level)).toEqual(['Beginner', 'Intermediate', 'Advanced'])
    for (const project of projects.slice(1)) {
      expect(project.criteria.reduce((sum, row) => sum + row.weight, 0)).toBe(100)
      expect(exercises[project.id]).toBeDefined()
    }
  })

  it('distinguishes largest count from highest rate', () => {
    const exercise = exercises['compare-repair-rates']!
    const correct = { river: '60', hill: '75.0', park: '70' }
    expect(checkDataPractice(exercise, correct, 'hill').every(row => row.ok)).toBe(true)
    expect(checkDataPractice(exercise, correct, 'river').find(row => row.id === 'choice')?.ok).toBe(false)
  })

  it('applies the inclusive sample size and uses the pooled denominator, not the mean of rates', () => {
    const exercise = exercises['allocate-clinic-slot']!
    expect(checkDataPractice(exercise, { oak: '70', maple: '55', pine: '44', overall: '50' }, 'maple').every(row => row.ok)).toBe(true)
    const bad = checkDataPractice(exercise, { oak: '70', maple: '55', pine: '44', overall: '56.3' }, 'oak')
    expect(bad.filter(row => !row.ok).map(row => row.id)).toEqual(['overall', 'choice'])
  })

  it('accepts rounding to one decimal and rejects blank or coercible nondecimal values', () => {
    const exercise = { ...exercises['compare-repair-rates']!, rows: [{ id: 'a', label: 'A', total: 3, success: 1 }] }
    expect(checkDataPractice(exercise, { a: '33.3' }, 'a').every(row => row.ok)).toBe(true)
    for (const a of ['', 'NaN', '3.33e1', '0x21', '33.3%', 'Infinity', '133.3', '33.4']) {
      expect(checkDataPractice(exercise, { a }, 'a')[0].ok).toBe(false)
    }
  })

  it('appends one scoped check without mutating existing learner evidence or truncating it', () => {
    const marker = dataPracticeEvidence('Transfer', 5)
    const existing = 'My note.\nMy table.'
    const once = appendDataPracticeEvidence(existing, marker)!
    expect(once).toBe(existing + '\n\n' + marker)
    expect(appendDataPracticeEvidence(once, marker)).toBe(once)
    expect(appendDataPracticeEvidence('a'.repeat(2000), marker)).toBeNull()
    expect(marker).toContain('5/5')
    expect(marker).toContain('not the submitted project')
  })
})
