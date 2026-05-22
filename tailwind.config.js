/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{js,jsx,ts,tsx}", "*.{js,ts,jsx,tsx,mdx}"],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        primary: '#0068FF',
        'primary-dark': '#0052CC',
        'primary-light': '#EAF4FF',
        secondary: '#00B7FF',
        accent: '#FFB020',
        'promo-red': '#EF4444',
        background: '#F4F9FF',
        surface: '#FFFFFF',
        border: '#D8E8FF',
        'border-strong': '#B8D7FF',
        success: '#16A34A',
        warning: '#F59E0B',
        danger: '#DC2626',
        text: '#0F172A',
        muted: '#64748B',
      }
    },
  },
  plugins: [],
}

