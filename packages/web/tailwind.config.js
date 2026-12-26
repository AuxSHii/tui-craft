/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Text"',
          '"SF Pro Display"',
          '"Inter"',
          '"Segoe UI"',
          'system-ui',
          'sans-serif',
        ],
        mono: [
          '"SF Mono"',
          '"JetBrains Mono"',
          'ui-monospace',
          'Menlo',
          'Monaco',
          'monospace',
        ],
      },
      colors: {
        chrome: '#161616',
        canvas: '#0c0c0c',
        control: '#232323',
        controlHi: '#2c2c2c',
        hair: '#292929',
        ink: '#f2f2f2',
        muted: '#8a8a8a',
        select: '#3b82f6',
      },
    },
  },
  plugins: [],
};
