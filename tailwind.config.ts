import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        app: 'var(--bg-app)',
        surface: 'var(--bg-surface)',
        subtle: 'var(--bg-surface-subtle)',
        borderSubtle: 'var(--border-subtle)',
        primary: 'var(--text-primary)',
        secondary: 'var(--text-secondary)',
        brand: {
          DEFAULT: 'var(--brand-primary)',
          teal: 'var(--brand-secondary)',
        },
        badge: {
          bg: 'var(--badge-bg)',
          text: 'var(--badge-text)',
        },
      },
      backgroundImage: {
        'hef-gradient': 'linear-gradient(135deg, #006B8F 0%, #1D9A8A 100%)',
        'hef-gradient-dark': 'linear-gradient(135deg, #084C61 0%, #11695E 100%)',
      },
    },
  },
  plugins: [],
};

export default config;