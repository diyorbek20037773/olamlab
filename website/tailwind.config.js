/** @type {import('tailwindcss').Config} */
// Ranglar src/index.css dagi CSS o'zgaruvchilaridan keladi: har tema o'z qiymatini beradi (../DESIGN.md, "Sayt").
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: 'var(--canvas)',
        ink: { DEFAULT: 'var(--ink)', 2: 'var(--ink-2)' },
        line: 'var(--line)',
        accent: { DEFAULT: 'var(--accent)', soft: 'var(--accent-soft)' },
        primary: { DEFAULT: 'var(--primary)', hover: 'var(--primary-hover)' },
        screen: '#0a1020', // video va lab oynasi ortidagi to'q rang
      },
      fontFamily: { sans: ['Inter', 'Inter Fallback', 'system-ui', 'Segoe UI', 'sans-serif'] },
      borderRadius: { panel: '1.25rem', inner: '0.875rem' },
    },
  },
  plugins: [],
}
