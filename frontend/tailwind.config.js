/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#0f172a', // Slate 900
        surface: '#1e293b', // Slate 800
        primary: '#3b82f6', // Blue 500
        primaryHover: '#2563eb', // Blue 600
        secondary: '#64748b', // Slate 500
        textMain: '#f8fafc', // Slate 50
        textMuted: '#94a3b8', // Slate 400
        success: '#10b981', // Emerald 500
        danger: '#ef4444', // Red 500
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
