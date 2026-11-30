/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        heading: ['"Outfit"', '"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        // Plus Jakarta Sans fallback provides bundled U+20B9 (₹) glyph on Windows 7 PCs
        mono: ['"JetBrains Mono"', '"Plus Jakarta Sans"', 'ui-monospace', 'SFMono-Regular', 'Consolas', 'monospace'],
      },
      colors: {
        forest: {
          950: '#041410',
          900: '#071E19',
          850: '#0A2922',
          800: '#0F352C',
          700: '#174B3F',
          600: '#1F6354',
        },
        canvas: '#F4F6F5',
      },
      borderRadius: {
        xs: '0.125rem',
      },
      boxShadow: {
        xs: '0 1px 2px 0 rgba(7, 30, 25, 0.05)',
        card: '0 1px 3px 0 rgba(7, 30, 25, 0.05), 0 1px 2px -1px rgba(7, 30, 25, 0.04)',
        sheet: '0 6px 24px -4px rgba(7, 30, 25, 0.10), 0 2px 6px -1px rgba(7, 30, 25, 0.05)',
      },
      keyframes: {
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%, 60%': { transform: 'translateX(-6px)' },
          '40%, 80%': { transform: 'translateX(6px)' },
        },
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(3px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        shake: 'shake 0.4s ease-in-out',
        'fade-in': 'fadeIn 0.2s ease-out',
      },
    },
  },
  plugins: [],
};
