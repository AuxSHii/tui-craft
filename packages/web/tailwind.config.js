/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Space Grotesk"', '"Segoe UI"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"Cascadia Code"', '"Fira Code"', 'ui-monospace', 'monospace'],
      },
      colors: {
        desk: '#0e0e0e',
        stage: '#111111',
        panel: '#171717',
        control: '#222222',
        frame: '#333333',
        frameHi: '#4a4a4a',
        ink: '#efece6',
        muted: '#8c8880',
        signal: '#f26430',
      },
    },
  },
  plugins: [],
};
