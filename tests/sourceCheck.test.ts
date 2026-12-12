import { describe, expect, it } from 'vitest'
import { appendSourceSummary, EVIDENCE_MAX, readSourceCheck, SOURCE_MAX, sourceSummary, type SourceCheck } from '../src/lib/sourceCheck'

const form: SourceCheck = {
  claim: 'A pencil appears bent in water.', reference: 'Optics textbook', locator: 'Page 42',
  finding: 'The diagram shows a change in light direction at the surface.', decision: 'keep',
}

describe('manual source check', () => {
  it('preserves the reference as plain text and accepts a book rather than requiring a URL', () => {
    expect(readSourceCheck({ ...form, reference: '  Book with <angle brackets>  ', extra: 'not stored' }))
      .toEqual({ ...form, reference: 'Book with <angle brackets>' })
  })
  it('rejects empty fields, missing decisions and oversized text', () => {
    expect(readSourceCheck({ ...form, locator: ' ' })).toBeUndefined()
    expect(readSourceCheck({ ...form, decision: 'verified' })).toBeUndefined()
    expect(readSourceCheck({ ...form, finding: 'x'.repeat(SOURCE_MAX + 1) })).toBeUndefined()
  })
  it('keeps a revise or drop decision visible, not a fact-checked badge', () => {
    expect(sourceSummary({ ...form, decision: 'revise' })).toContain('My decision: Revise the claim')
    expect(sourceSummary({ ...form, decision: 'drop' })).toContain('My decision: Drop the claim')
  })
  it('appends without replacing draft text and prevents duplicate or over-limit additions', () => {
    const first = appendSourceSummary('Keep existing draft text.', form)
    expect(first).toEqual({ kind: 'ready', text: 'Keep existing draft text.\n\n' + sourceSummary(form) })
    if (first.kind !== 'ready') throw new Error('missing summary')
    expect(appendSourceSummary(first.text, form)).toEqual({ kind: 'duplicate' })
    expect(appendSourceSummary('x'.repeat(EVIDENCE_MAX), form)).toEqual({ kind: 'full' })
  })
})
