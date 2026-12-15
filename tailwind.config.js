/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#fef2f2', 100: '#fee2e2', 200: '#fecaca', 300: '#fca5a5',
          400: '#f87171', 500: '#b92b27', 600: '#a32420', 700: '#8a1f1c',
          800: '#6d1a17', 900: '#4c1210',
        },
        ink: {
          50: '#f7f7f8', 100: '#ececf0', 800: '#23232b', 900: '#17171d',
          950: '#101014',
        },
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto',
          '"Helvetica Neue"', 'Arial', 'sans-serif'],
        serif: ['Georgia', '"Times New Roman"', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(16,16,20,.05), 0 8px 24px -12px rgba(16,16,20,.18)',
        lift: '0 2px 4px rgba(16,16,20,.06), 0 16px 40px -16px rgba(16,16,20,.28)',
      },
    },
  },
  plugins: [],
};
