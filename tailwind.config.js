/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter Variable"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      // Design tokens. Keep every colour in the app coming from here.
      colors: {
        app: '#0a0f1a', // page background
        panel: '#0f1626', // cards, sidebar
        raised: '#151e32', // hover / inputs / nested surfaces
        line: '#1f2b44', // borders
        fg: '#e6ebf5', // primary text
        muted: '#9eaac2', // secondary text
        subtle: '#8592ab', // tertiary text / placeholders (>=5.3:1 on panel/raised)
        accent: { DEFAULT: '#3b82f6', hover: '#5b96f7', soft: 'rgba(59,130,246,0.14)' },
        status: {
          active: '#34d399',
          idle: '#fbbf24',
          offline: '#8491a8',
          maintenance: '#a78bfa',
        },
        severity: { critical: '#f87171', warning: '#fbbf24', info: '#60a5fa' },
      },
      fontSize: { xs: ['12px', '16px'], sm: ['13px', '18px'], base: ['14px', '20px'] },
      borderRadius: { DEFAULT: '6px', md: '8px', lg: '10px' },
    },
  },
  plugins: [],
}
