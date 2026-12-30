const plugin = require('tailwindcss/plugin');

// Phones, plus any larger device whose main pointer is a finger.
const TOUCH = '@media (max-width: 767px), (pointer: coarse)';

const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** Public site: templates/base.html and templates/portfolio. */
module.exports = {
  darkMode: 'class',
  content: {
    relative: true,
    files: ['../templates/base.html', '../templates/portfolio/**/*.html', '../portfolio/views.py'],
  },
  theme: {
    extend: {
      colors: {
        bg: token('bg'),
        'bg-alt': token('bg-alt'),
        surface: token('surface'),
        ink: token('ink'),
        muted: token('muted'),
        line: token('line'),
        accent: token('accent'),
        'accent-btn': token('accent-btn'),
        'on-accent': token('on-accent'),
      },
      fontFamily: {
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      // Smallest text size: 12px with a mouse, 14px on touch screens (see site.css).
      fontSize: { xs: ['var(--text-xs)', { lineHeight: 'var(--text-xs-lh)' }] },
    },
  },
  plugins: [plugin(({ addVariant }) => addVariant('touch', TOUCH))],
};
