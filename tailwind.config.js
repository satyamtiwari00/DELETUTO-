/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Semantic theme tokens from src/index.css. Tailwind keeps opacity modifiers available.
        ink: {
          deep: 'rgb(var(--surface-inset) / <alpha-value>)',
          page: 'rgb(var(--surface-canvas) / <alpha-value>)',
          card: 'rgb(var(--surface-panel) / <alpha-value>)',
          raised: 'rgb(var(--surface-raised) / <alpha-value>)',
          hover: 'rgb(var(--surface-hover) / <alpha-value>)',
          line: 'rgb(var(--border-subtle) / <alpha-value>)',
          lineStrong: 'rgb(var(--border-control) / <alpha-value>)',
        },
        text: {
          DEFAULT: 'rgb(var(--content-primary) / <alpha-value>)',
          2: 'rgb(var(--content-secondary) / <alpha-value>)',
          3: 'rgb(var(--content-tertiary) / <alpha-value>)',
        },
        accent: {
          DEFAULT: 'rgb(var(--brand-action) / <alpha-value>)',
          strong: 'rgb(var(--brand-hover) / <alpha-value>)',
          ink: 'rgb(var(--brand-ink) / <alpha-value>)',
        },
        info: 'rgb(var(--status-info) / <alpha-value>)',
        teal: { DEFAULT: 'rgb(var(--brand-action) / <alpha-value>)', ink: 'rgb(var(--brand-ink) / <alpha-value>)' },
        ok: 'rgb(var(--status-ok) / <alpha-value>)',
        warn: 'rgb(var(--status-warn) / <alpha-value>)',
        bad: 'rgb(var(--status-bad) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['"Inter Variable"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono Variable"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      borderRadius: { control: '8px', card: '12px', panel: '16px' },
      transitionTimingFunction: { out: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      keyframes: {
        rise: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fade: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
      },
      animation: {
        rise: 'rise 320ms cubic-bezier(0.22, 1, 0.36, 1) both',
        fade: 'fade 200ms cubic-bezier(0.22, 1, 0.36, 1) both',
      },
    },
  },
  plugins: [],
}
