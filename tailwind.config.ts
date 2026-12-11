import type { Config } from 'tailwindcss';

const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['class'],
  theme: {
    extend: {
      colors: {
        bg: v('bg'), surface: v('surface'), ink: v('ink'), muted: v('muted'), line: v('line'),
        primary: v('primary'), 'on-primary': v('on-primary'), soft: v('soft'), accent: v('accent'),
        warn: v('warn'), 'warn-soft': v('warn-soft'), good: v('good'), 'good-soft': v('good-soft'),
        reading: v('reading'), 'reading-soft': v('reading-soft'), library: v('library'), 'library-soft': v('library-soft'),
        stats: v('stats'), 'stats-soft': v('stats-soft'), challenge: v('challenge'), 'challenge-soft': v('challenge-soft'),
      },
      fontFamily: {
        display: ['"Newsreader Variable"', 'Georgia', 'serif'],
        sans: ['"Figtree Variable"', 'system-ui', 'sans-serif'],
      },
      borderRadius: { card: '18px' },
      boxShadow: { lift: '0 1px 2px rgb(0 0 0 / 0.04), 0 12px 32px rgb(0 0 0 / 0.10)' },
      minHeight: { tap: '44px' },
      minWidth: { tap: '44px' },
    },
  },
  plugins: [],
} satisfies Config;
