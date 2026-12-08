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
          muted: '#64748b',
          line: '#e2e8f0',
          canvas: '#f4f7fb',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'Arial', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        hs: '0 24px 70px rgba(12,33,66,0.12)',
        card: '0 14px 36px -8px rgba(16,40,75,0.08)',
        glow: '0 16px 38px -6px rgba(23,105,210,0.28)',
      },
    },
  },
  plugins: [],
};
