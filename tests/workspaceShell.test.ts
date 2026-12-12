import { describe, expect, it } from 'vitest'
import { readTheme, resolveTheme } from '../src/lib/appearance'
import { searchWorkspace } from '../src/lib/workspaceSearch'

describe('appearance', () => {
  it('preserves dark for old, missing or malformed preferences', () => {
    expect(readTheme(null)).toBe('dark')
    expect(readTheme('DARKER')).toBe('dark')
  })

  it('distinguishes explicit themes from system preferences', () => {
    expect(resolveTheme(readTheme('system'), false)).toBe('light')
    expect(resolveTheme(readTheme('system'), true)).toBe('dark')
    expect(resolveTheme(readTheme('light'), true)).toBe('light')
    expect(resolveTheme(readTheme('dark'), false)).toBe('dark')
  })
})

describe('workspace search', () => {
  const pages = [
    { title: 'Web Development Pilot', to: '/web-pilot', label: 'Practice path', terms: 'HTML CSS' },
    { title: 'Build your first landing page', to: '/web-pilot/landing-page', label: 'Web Pilot challenge', terms: 'HTML CSS' },
  ]

  it('ranks an exact or leading title before a label-only match', () => {
    expect(searchWorkspace(pages.toReversed(), 'web', 1)).toEqual([pages[0]])
    expect(searchWorkspace(pages, '  build YOUR   FIRST landing page  ')).toEqual([pages[1]])
  })

  it('matches across title and keywords, handles missing terms, and respects the cap', () => {
    expect(searchWorkspace(pages, 'html landing')).toEqual([pages[1]])
    expect(searchWorkspace(pages, 'html missing')).toEqual([])
    expect(searchWorkspace(pages, '', 1)).toEqual([pages[0]])
  })
})
