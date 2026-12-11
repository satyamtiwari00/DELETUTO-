import { describe, expect, it } from 'vitest'
import { identifyEvidence } from '../src/lib/localEvidence'

const b = (...bytes: number[]) => new Uint8Array(bytes)
describe('local evidence file policy', () => {
  it('requires the correct filename extension and binary signature', () => {
    expect(identifyEvidence('WORK.PNG', b(137,80,78,71,13,10,26,10))).toBe('image/png')
    expect(identifyEvidence('work.jpeg', b(255,216,255))).toBe('image/jpeg')
    expect(identifyEvidence('work.webp', b(82,73,70,70,0,0,0,0,87,69,66,80))).toBe('image/webp')
    expect(identifyEvidence('work.pdf', b(37,80,68,70,45))).toBe('application/pdf')
    expect(identifyEvidence('work.png', b(60,115,118,103,62))).toBeUndefined()
    expect(identifyEvidence('work.html', b(137,80,78,71,13,10,26,10))).toBeUndefined()
    expect(identifyEvidence('work.svg', b(60,115,118,103,62))).toBeUndefined()
    expect(identifyEvidence('work.png.exe', b(137,80,78,71,13,10,26,10))).toBeUndefined()
  })
})
