/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#2B2142', soft: '#5E5578', mute: '#8A83A3' },
        lilac: {
          25: '#FCFAFF', 50: '#F7F3FF', 100: '#EEE7FF', 200: '#DDD0FF', 300: '#C4B0FF',
          400: '#A88CFA', 500: '#8B67F0', 600: '#7448DB', 700: '#5D37B8', 800: '#472B8F', 900: '#2E1C5E',
        },
        blush: { 50: '#FFF3F8', 100: '#FFE3EF', 200: '#FFC9E0', 300: '#FBA3C9', 400: '#F472B6', 500: '#E9489A', 600: '#C92E7F' },
        mint: { 50: '#EEFBF5', 100: '#D3F5E5', 600: '#1F8F63', 700: '#176F4D' },
        amber: { 50: '#FFF8EB', 100: '#FFEBC8', 700: '#9A5B05' },
      },
      fontFamily: {
        sans: ['"Figtree Variable"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Fraunces Variable"', 'ui-serif', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(70, 40, 140, 0.04), 0 8px 24px -12px rgba(94, 55, 184, 0.16)',
        pop: '0 20px 50px -18px rgba(94, 55, 184, 0.35)',
      },
    },
  },
  plugins: [],
};
