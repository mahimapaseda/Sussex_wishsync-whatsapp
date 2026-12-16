/** Mirrors the config that used to live inline in index.html (Tailwind CDN). */
module.exports = {
  content: ['./src/public/index.html', './src/public/app.js'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', '"Segoe UI"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace']
      },
      colors: {
        brand: {
          DEFAULT: '#1B365D',
          hover: '#244679',
          soft: '#EEF2F8'
        }
      }
    }
  },
  plugins: []
};
