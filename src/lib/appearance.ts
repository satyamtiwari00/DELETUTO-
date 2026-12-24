export const THEME_KEY = 'doloop:appearance:v1'
export const themes = ['dark', 'light', 'system'] as const
export type Theme = typeof themes[number]

export function readTheme(value: string | null): Theme {
  return value === 'light' || value === 'system' ? value : 'dark'
}

export function getTheme(): Theme {
  try { return readTheme(localStorage.getItem(THEME_KEY) ?? 'light') } catch { return 'light' }
}

export function resolveTheme(theme: Theme, systemDark: boolean): 'dark' | 'light' {
  return theme === 'system' ? systemDark ? 'dark' : 'light' : theme
}

export function applyTheme(theme: Theme) {
  const choice = resolveTheme(theme, window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.dataset.theme = choice
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', choice === 'light' ? '#ffffff' : '#09090b')
}

export function chooseTheme(theme: Theme): boolean {
  document.documentElement.dataset.appearancePicked = 'true'
  applyTheme(theme)
  try { localStorage.setItem(THEME_KEY, theme); window.dispatchEvent(new CustomEvent('doloop:themechange', { detail: theme })); return true } catch { return false }
}

export function initTheme() {
  const syncPreference = () => {
    try {
      if (localStorage.getItem(THEME_KEY) !== null) document.documentElement.dataset.appearancePicked = 'true'
      else delete document.documentElement.dataset.appearancePicked
    } catch { /* no saved preference */ }
  }
  syncPreference()
  applyTheme(getTheme())
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (getTheme() === 'system') applyTheme('system')
  })
  window.addEventListener('storage', (event) => {
    if (event.key === THEME_KEY || event.key === null) { syncPreference(); applyTheme(getTheme()) }
  })
}
