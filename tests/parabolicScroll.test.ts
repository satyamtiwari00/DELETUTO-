import { describe, expect, it } from 'vitest'
import { parabolicSectionOffset } from '../src/lib/parabolicScroll'

describe('parabolic section scroll', () => {
  it('starts below the final position and ends with no offset', () => {
    expect(parabolicSectionOffset(1000, 900, -1, false)).toEqual({ x: -48, y: 60, opacity: 0.88 })
    expect(parabolicSectionOffset(400, 900, 1, false)).toEqual({ x: 0, y: 0, opacity: 1 })
  })
  it('travels half the horizontal distance and a quarter of the vertical distance at halfway', () => {
    const mid = parabolicSectionOffset((0.92 - 0.29 / 2) * 900, 900, 1, false)
    expect(mid.x).toBeCloseTo(24)
    expect(mid.y).toBeCloseTo(15)
    expect(mid.opacity).toBeCloseTo(0.97)
  })
  it('starts the curve correctly for a section already partially visible on opening', () => {
    expect(parabolicSectionOffset(636, 900, -1, false, 636)).toEqual({ x: -48, y: 60, opacity: 0.88 })
    expect(parabolicSectionOffset(480, 900, -1, false, 636).y).toBeLessThan(10)
  })
  it('limits motion on smaller screens and handles no viewport', () => {
    expect(parabolicSectionOffset(1000, 900, 1, true)).toEqual({ x: 14, y: 32, opacity: 0.88 })
    expect(parabolicSectionOffset(200, 0, 1, true)).toEqual({ x: 0, y: 0, opacity: 1 })
  })
})

