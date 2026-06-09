/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#3B82F6',
        secondary: '#2563EB',
        appBackground: '#F8FAFC',
        ink: '#0F172A',
        success: '#22C55E',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        premium: '0 24px 70px rgba(15, 23, 42, 0.12)',
        glass: '0 18px 48px rgba(37, 99, 235, 0.16)',
        glow: '0 0 34px rgba(59, 130, 246, 0.45)',
      },
      backgroundImage: {
        'blue-gradient': 'linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)',
      },
    },
  },
  plugins: [],
};
