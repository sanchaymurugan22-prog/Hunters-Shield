/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        hs: {
          navy: '#10284b',
          navy2: '#183b68',
          blue: '#1769d2',
          blue2: '#eaf2ff',
          orange: '#f28a32',
          green: '#159768',
          ink: '#17263c',
          muted: '#718096',
          line: '#e5ebf2',
          canvas: '#f4f7fb',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'Arial', 'sans-serif'],
      },
      boxShadow: {
        hs: '0 24px 70px rgba(22,43,73,0.10)',
        card: '0 12px 34px rgba(22,43,73,0.07)',
      },
    },
  },
  plugins: [],
};
