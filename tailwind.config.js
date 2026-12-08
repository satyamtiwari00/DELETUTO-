/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Navy-tinted neutral ramp. Surfaces stay quiet, the accent is used rarely.
        ink: {
          deep: '#080b17',
          page: '#0c1020',
          card: '#121729',
          raised: '#1b2136',
          line: 'rgba(236, 239, 247, 0.08)',
          lineStrong: 'rgba(236, 239, 247, 0.16)',
        },
        text: {
          DEFAULT: '#eceff7',
          2: '#a5adc4',
          3: '#838ca7',
        },
        accent: {
          DEFAULT: '#6b95ff',
          strong: '#8aadff',
          ink: '#07091a',
        },
        teal: { DEFAULT: '#3cc8b4', ink: '#04201c' },
        ok: '#4cc38a',
        warn: '#e0a847',
        bad: '#ef6b6b',
      },
      fontFamily: {
        sans: ['"Geist Variable"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono Variable"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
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
