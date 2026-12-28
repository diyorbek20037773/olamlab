/** @type {import('tailwindcss').Config} */
// Palitra ../DESIGN.md dan: siyanit, indigo, pushti; oltin faqat asosiy tugma uchun.
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#ecfaff', 100: '#d3f3fd', 200: '#aee8fa', 300: '#8ae0f7', 400: '#5ad2f0',
          500: '#2aa9d6', 600: '#0c7aa8', 700: '#0a6389', 800: '#0b4f6d', 900: '#0c3f57',
        },
        purple: { 400: '#a5a2f7', 500: '#7b78e8', 600: '#5a55cf' },
        rose: { 400: '#f093bf', 500: '#e0609c', 600: '#b93674' },
        success: { 400: '#5ce0a8', 500: '#22b67c', 600: '#0b7f54' },
        gold: { 300: '#fbdcb0', 400: '#f8c98c', 500: '#efb368' },
        ink: { 950: '#03061c', 900: '#050a24', 800: '#0d1440', 700: '#1a2458' },
      },
      fontFamily: {
        sans: ['Manrope', 'system-ui', 'sans-serif'],
        display: ['Unbounded', 'Manrope', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
