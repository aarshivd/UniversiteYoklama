/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './App.{js,jsx,ts,tsx}',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        university: {
          navy: '#262F59',
          'navy-light': '#3A4580',
          turquoise: '#12A7CD',
          'turquoise-light': '#5BC4DE',
          gold: '#B99C71',
          orange: '#EF7F1A',
          gray: '#727271',
        },
        primary: {
          50: '#EEF2FF',
          100: '#E0E7FF',
          200: '#C7D2FE',
          500: '#262F59',
          600: '#1E2548',
          700: '#171C37',
          800: '#0F1226',
          900: '#0A0D1A',
        },
        accent: {
          50: '#E6F7FC',
          100: '#CCF0F9',
          500: '#12A7CD',
          600: '#0E8AAD',
          700: '#0A6D8D',
        },
        success: { DEFAULT: '#10B981', light: '#D1FAE5', dark: '#065F46' },
        error: { DEFAULT: '#F43F5E', light: '#FFE4E6', dark: '#9F1239' },
        warning: { DEFAULT: '#F59E0B', light: '#FEF3C7', dark: '#92400E' },
        info: { DEFAULT: '#3B82F6', light: '#DBEAFE', dark: '#1E40AF' },
      },
      borderRadius: {
        'glass': '20px',
        'glass-sm': '12px',
        'glass-lg': '24px',
      },
      backdropBlur: {
        'glass': '20px',
        'glass-heavy': '40px',
      },
      spacing: {
        'screen': '20px',
        'card': '16px',
      },
    },
  },
  plugins: [],
};
