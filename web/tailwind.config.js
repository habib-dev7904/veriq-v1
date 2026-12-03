/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#09090b',
        panel: '#0f0f12',
        raised: '#16161a',
        line: '#26262c',
        fg: '#ececef',
        muted: '#8d8d97',
        dim: '#5c5c66',
        pass: '#3ecf8e',
        fail: '#f0616d',
        warn: '#e5a23b',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
    },
  },
};
