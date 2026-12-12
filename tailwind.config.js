import defaultTheme from 'tailwindcss/defaultTheme';

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Space Grotesk"', ...defaultTheme.fontFamily.sans],
      },
      boxShadow: {
        aurora: '0 40px 80px -40px rgba(56, 189, 248, 0.35)',
      },
      colors: {
        slate: {
          50: '#050505',
          100: '#0a0a0a',
          200: '#171717',
          300: '#292929',
          400: '#737373',
          500: '#a3a3a3',
          600: '#c4c4c4',
          700: '#e5e5e5',
          800: '#f1f1f1',
          900: '#fafafa',
          950: '#121212',
        },
        gallery: {
          midnight: '#020617',
          indigo: '#4338ca',
        },
      },
    },
  },
  plugins: [],
};
