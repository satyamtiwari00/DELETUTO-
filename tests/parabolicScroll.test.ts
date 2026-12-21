import { describe, expect, it } from 'vitest'
import { parabolicSectionOffset } from '../src/lib/parabolicScroll'

describe('parabolic section scroll', () => {
  it('starts below the final position and ends with no offset', () => {
    expect(parabolicSectionOffset(1000, 900, -1, false)).toEqual({ x: -24, y: 44 })
    expect(parabolicSectionOffset(400, 900, 1, false)).toEqual({ x: 0, y: 0 })
  })
  it('travels half the horizontal distance and a quarter of the vertical distance at halfway', () => {
    const mid = parabolicSectionOffset((0.92 - 0.29 / 2) * 900, 900, 1, false)
    expect(mid.x).toBeCloseTo(12)
    expect(mid.y).toBeCloseTo(11)
  })
  it('starts the curve correctly for a section already partially visible on opening', () => {
    expect(parabolicSectionOffset(636, 900, -1, false, 636)).toEqual({ x: -24, y: 44 })
    expect(parabolicSectionOffset(480, 900, -1, false, 636).y).toBeLessThan(8)
  })
  it('limits motion on smaller screens and handles no viewport', () => {
    expect(parabolicSectionOffset(1000, 900, 1, true)).toEqual({ x: 12, y: 29 })
    expect(parabolicSectionOffset(200, 0, 1, true)).toEqual({ x: 0, y: 0 })
  })
})
