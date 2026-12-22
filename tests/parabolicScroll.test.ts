import { describe, expect, it } from 'vitest'
import { curvedEntrance } from '../src/lib/parabolicScroll'

const rest = { y: 0, tilt: 0, scale: 1, opacity: 1 }

describe('curved section entrance', () => {
  it('starts low, tilted and narrow, then settles flat', () => {
    const start = curvedEntrance(900, 900, false, 2000)
    expect(start.y).toBe(96)
    expect(start.tilt).toBe(30)
    expect(start.scale).toBeCloseTo(0.85)
    expect(curvedEntrance(200, 900, false, 2000)).toEqual(rest)
  })
  it('moves steadily toward rest as the element rises', () => {
    const values = [850, 750, 650].map(top => curvedEntrance(top, 900, false, 2000).y)
    expect(values[0]).toBeGreaterThan(values[1])
    expect(values[1]).toBeGreaterThan(values[2])
  })
  it('finishes for an element at the very end of the page', () => {
    expect(curvedEntrance(800, 900, false, 2000, 1200)).toEqual(rest)
  })
  it('is gentler on phones and safe without a viewport', () => {
    expect(curvedEntrance(900, 900, true, 2000).y).toBe(56)
    expect(curvedEntrance(100, 0, true)).toEqual(rest)
  })
})
