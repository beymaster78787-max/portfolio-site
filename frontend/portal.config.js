/** Private dashboard: templates/dashboard. */
module.exports = {
  darkMode: 'class',
  content: {
    relative: true,
    files: ['../templates/dashboard/**/*.html', '../dashboard/views.py'],
  },
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Newsreader"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        amber: { 300: '#F2C572', 400: '#E8AA42', 500: '#E8AA42', 600: '#D4942A' },
      },
    },
  },
};
