/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}', './features/**/*.{js,jsx}', './providers/**/*.{js,jsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        pc: {
          primary: '#1F3A5F',
          primaryDark: '#162B47',
          primarySoft: '#E8EEF5',
          background: '#FFFFFF',
          backgroundMuted: '#F8FAFC',
          surface: '#FFFFFF',
          surfaceMuted: '#F4F6F8',
          accent: '#F28C38',
          accentSoft: '#FFE7D2',
          text: '#1A1A1A',
          textMuted: '#6B7280',
          border: '#E5E7EB',
          borderStrong: '#D1D5DB',
          success: '#4CAF50',
          warning: '#FFA726',
          danger: '#DC2626',
          info: '#4A90A4',
        },
      },
      borderRadius: {
        'pc-sm': '8px',
        'pc-md': '12px',
        'pc-lg': '16px',
        'pc-xl': '20px',
        'pc-2xl': '24px',
      },
      boxShadow: {
        'pc-soft': '0px 6px 18px rgba(31, 58, 95, 0.08)',
        'pc-card': '0px 10px 24px rgba(31, 58, 95, 0.10)',
        'pc-floating': '0px 16px 36px rgba(31, 58, 95, 0.14)',
      },
    },
  },
  plugins: [],
};
