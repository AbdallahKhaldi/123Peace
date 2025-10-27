/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f5f7fa',
          100: '#eaeef4',
          200: '#d0dae6',
          300: '#a7bcd1',
          400: '#7898b8',
          500: '#567ba1',
          600: '#426186',
          700: '#364f6d',
          800: '#30445c',
          900: '#2b3a4e',
        },
        offwhite: {
          DEFAULT: '#fafaf9',
          50: '#ffffff',
          100: '#fafaf9',
          200: '#f5f5f4',
          300: '#e7e5e4',
        }
      }
    },
  },
  plugins: [],
}
