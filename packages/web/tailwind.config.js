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
        void: '#100b0e',
        pane: '#181015',
        control: '#24181f',
        hair: '#31212a',
        wine: '#7c0e44',
        rose: '#aa5e7a',
        blush: '#d49a9a',
        cream: '#f2dace',
        muted: '#b08f8d',
      },
    },
  },
  plugins: [],
};
