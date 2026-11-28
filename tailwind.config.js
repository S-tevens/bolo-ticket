/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        rail: { 900: "#0b1f4b", 800: "#13306b", 700: "#1d438f", 100: "#e6ecf8" },
        saffron: { 500: "#f59e0b", 600: "#d97706" },
      },
      fontFamily: {
        sans: ["'Noto Sans'", "'Noto Sans Devanagari'", "'Noto Sans Bengali'", "'Noto Sans Oriya'", "'Noto Sans Tamil'", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
