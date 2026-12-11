import { describe, expect, it } from 'vitest'
import { MAX_DEBUG_FIELD, MAX_DEBUG_ENTRIES, readDebugEntries, readDebugInput } from '../src/lib/debugJournal'

const input = { problem: 'The button is hidden.', attempt: 'Changed the spacing.', result: 'Visible now.', next: 'Check mobile.' }
const sample = { ...input, id: 'entry-1', at: '2026-12-11T18:45:00.000Z', version: 2 }

describe('debug journal persistence', () => {
  it('keeps text, trims margins and strips unexpected fields', () => {
    const next = '<b>Try another option</b> – अगला'
    expect(readDebugInput({ ...input, next: '  ' + next + ' ', extra: 'not stored' })).toEqual({ ...input, next })
  })
  it('rejects blank, wrong-type and oversized inputs', () => {
    expect(readDebugInput({ ...input, attempt: '\n  ' })).toBeNull()
    expect(readDebugInput({ ...input, result: 4 })).toBeNull()
    expect(readDebugInput({ ...input, next: 'x'.repeat(MAX_DEBUG_FIELD + 1) })).toBeNull()
  })
  it('accepts old progress without a journal and filters malformed or duplicate entries', () => {
    expect(readDebugEntries(undefined)).toBeUndefined()
    expect(readDebugEntries([null, { ...sample, at: 'error' }, { ...sample, version: 0 }, sample, sample])).toEqual([sample])
  })
  it('limits the journal on load without dropping the first attempt', () => {
    const entries = Array.from({ length: MAX_DEBUG_ENTRIES + 4 }, (_, i) => ({ ...sample, id: 'entry-' + i }))
    expect(readDebugEntries(entries)).toEqual(entries.slice(0, MAX_DEBUG_ENTRIES))
  })
})
