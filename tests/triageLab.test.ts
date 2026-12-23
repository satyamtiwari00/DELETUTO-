import { describe, expect, it } from 'vitest'
import { addTriageEvidence, checkTriage, readTriageRuns, recordTriageRun, triageCases, triageCount, triageEvidence } from '../src/lib/triageLab'

const correct = [
  { id: 'A1', category: 'billing', priority: 'normal' },
  { id: 'A2', category: 'delivery', priority: 'urgent' },
  { id: 'A3', category: 'product', priority: 'normal' },
  { id: 'A4', category: 'complaint', priority: 'urgent' },
  { id: 'A5', category: 'needs_human', priority: 'normal' },
  { id: 'A6', category: 'delivery', priority: 'normal' },
]
function checked(raw: string) {
  const r = checkTriage(raw)
  if ('error' in r) throw new Error(r.error)
  return r.results
}

describe('support triage practice', () => {
  it('checks the category and urgency separately with fixed expected results', () => {
    const baseline = correct.map(row => row.id === 'A3' ? { ...row, priority: 'urgent' } :
      row.id === 'A6' ? { ...row, category: 'billing' } : row)
    const results = checked(JSON.stringify(baseline.reverse()))
    expect(triageCount(results)).toBe(4)
    expect(results.find(row => row.id === 'A3')).toEqual({ id: 'A3', present: true, categoryOk: true, priorityOk: false })
    expect(results.find(row => row.id === 'A6')).toEqual({ id: 'A6', present: true, categoryOk: false, priorityOk: true })
  })
  it('handles Markdown fences and displays missing cases without credit', () => {
    const fence = String.fromCharCode(96).repeat(3)
    const run = checked(fence + 'JSON\n' + JSON.stringify(correct.slice(0, 1)) + '\n' + fence)
    expect(run).toHaveLength(triageCases.length)
    expect(triageCount(run)).toBe(1)
    expect(run[1].present).toBe(false)
  })
  it('rejects invalid structures, injected markup, wrong keys and duplicates', () => {
    for (const bad of ['', '<script>alert(1)</script>', '{}', '[]', 'x'.repeat(12001),
      JSON.stringify([correct[0], correct[0]]), JSON.stringify([{ ...correct[0], extra: 2 }]),
      JSON.stringify([{ ...correct[0], category: '<b>billing</b>' }]),
      JSON.stringify([{ ...correct[0], id: '__proto__' }]),
    ]) expect(checkTriage(bad)).toHaveProperty('error')
  })
  it('retains the original comparison across runs and keeps only bounded case decisions', () => {
    const first = checked(JSON.stringify(correct.slice(0, 1)))
    const latest = checked(JSON.stringify(correct))
    const runs = recordTriageRun(recordTriageRun(undefined, first), latest)
    expect(runs.attempts).toBe(2)
    expect(triageCount(runs.baseline)).toBe(1)
    expect(triageCount(runs.latest)).toBe(6)
    expect(triageEvidence(runs)).toContain('First attempt: 1/6. Latest attempt: 6/6.')
    expect(readTriageRuns(JSON.parse(JSON.stringify(runs)))).toEqual(runs)
    expect(readTriageRuns({ ...runs, latest: [] })).toBeUndefined()
    expect(JSON.stringify(runs)).not.toContain('billing')
  })
  it('replaces its prior report while preserving learner notes and rejects overflow', () => {
    const original = 'मेरे अपने परीक्षण नोट'
    const first = recordTriageRun(undefined, checked(JSON.stringify(correct.slice(0, 1))))
    const latest = recordTriageRun(first, checked(JSON.stringify(correct)))
    const appended = addTriageEvidence(original, first)!
    const legacy = appended.replaceAll('DELETUTO', 'DOLOOP')
    const upgraded = addTriageEvidence(legacy, latest)!
    expect(upgraded).toContain(original)
    expect(upgraded).toContain('DELETUTO · Customer message check')
    expect(upgraded).not.toContain('DOLOOP')
    expect(upgraded).not.toContain('Latest attempt: 1/6')
    const replaced = addTriageEvidence(appended + '\nबाद का नोट', latest)!
    expect(replaced).toContain(original)
    expect(replaced).toContain('बाद का नोट')
    expect(replaced).toContain('Latest attempt: 6/6')
    expect(replaced).not.toContain('Latest attempt: 1/6')
    const migrated = addTriageEvidence('Notes before\n⟦ दूलूप जाँच शुरू ⟧\nOld report\n⟦ दूलूप जाँच खत्म ⟧\nNotes after', latest)!
    expect(migrated).toContain('Notes before')
    expect(migrated).toContain('Notes after')
    expect(migrated).not.toContain('Old report')
    expect(migrated).toContain('Latest attempt: 6/6')
    expect(addTriageEvidence('क'.repeat(1950), latest)).toBeNull()
  })
})
