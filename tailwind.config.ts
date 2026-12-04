import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // CSS Variable based colors
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        // Neutral ramp: graphite, the only surface colour. Remaps every gray-* class.
        gray: {
          50: '#f7f7f7',
          100: '#ededed',
          200: '#cfcfd3',
          300: '#a1a1a6',
          400: '#85858b',
          500: '#6b6b71',
          600: '#3a3a3e',
          700: '#2a2a2d',
          800: '#19191b',
          900: '#141415',
          950: '#0f0f10',
        },
        // One accent: chalk lime. Dark text goes on top of it.
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
          50: '#f7fde4',
          100: '#ecfbc0',
          200: '#dcf78a',
          300: '#dcff7a',
          400: '#d2ff4d',
          500: '#c6ff1a',
          600: '#a9e612',
          700: '#9bc42c',
          800: '#526b14',
          900: '#35460e',
          950: '#1d2707',
        },
        // Landing page aliases: page graphite, chalk text, the lime accent
        night: '#141415',
        chalk: '#ededed',
        signal: '#c6ff1a',
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        heading: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s cubic-bezier(0.22, 1, 0.36, 1)',
        'slide-up': 'slideUp 0.4s cubic-bezier(0.22, 1, 0.36, 1)',
        'scroll-cue': 'scrollCue 1.8s cubic-bezier(0.22, 1, 0.36, 1) infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(8px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        // A chevron drops and fades, then restarts from above
        scrollCue: {
          '0%': { transform: 'translateY(-6px)', opacity: '0' },
          '30%': { opacity: '1' },
          '70%': { transform: 'translateY(6px)', opacity: '0' },
          '100%': { transform: 'translateY(6px)', opacity: '0' },
        },
      },
    },
  },
  plugins: [],
  darkMode: 'class',
};

export default config;
