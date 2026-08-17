import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0b0f19',
        char: '#111827',
        stub: '#1e293b',
        line: '#334155',
        paper: '#f8fafc',
        faint: '#94a3b8',
        amber: '#38bdf8',
        amberdim: '#0284c7',
        ketchup: '#3b82f6',
        mustard: '#60a5fa',
        greenok: '#06b6d4',
      },
      fontFamily: {
        display: ['"Oswald"', 'sans-serif'],
        body: ['"Inter"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      backgroundImage: {
        perf: 'repeating-linear-gradient(90deg, transparent, transparent 5px, rgba(148,163,184,0.35) 5px, rgba(148,163,184,0.35) 6px)',
      },
    },
  },
  plugins: [],
};

export default config;