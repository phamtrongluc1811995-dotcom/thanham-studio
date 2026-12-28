/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        studio: {
          bg: '#F8FAFC',
          card: '#FFFFFF',
          border: '#E2E8F0',
          primary: '#0F766E',
          'primary-hover': '#115E59',
          recording: '#E11D48',
          target: '#10B981',
          warning: '#F59E0B',
        },
      },
    },
  },
  plugins: [],
};
