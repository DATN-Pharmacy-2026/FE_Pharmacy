/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{js,jsx,ts,tsx}", "*.{js,ts,jsx,tsx,mdx}"],
  darkMode: 'class', // Enable dark mode with class strategy
  theme: {
    extend: {
      colors: {
        // Add custom colors that work with theme system
        primary: {
          light: '#4A90E2',
          dark: '#6366f1',
        },
        background: {
          light: '#ffffff', 
          dark: '#1a1a1a',
        },
        foreground: {
          light: '#333333',
          dark: '#ffffff', 
        }
      }
    },
  },
  plugins: [],
}

