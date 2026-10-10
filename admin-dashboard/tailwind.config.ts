import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    screens: {
      'xs': '375px',
      'sm': '640px',
      'md': '768px',
      'lg': '1024px',
      'xl': '1280px',
      '2xl': '1536px',
    },
    extend: {
      borderWidth: {
        '2.5': '2.5px',
        '3': '3px',
      },
      borderRadius: {
        'xl': '14px',
        '2xl': '18px',
        '3xl': '24px',
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
        mono: [
          'JetBrains Mono',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace',
        ],
      },
      boxShadow: {
        'brutal-xs': '1.5px 1.5px 0px 0px currentColor',
        'brutal-sm': '2px 2px 0px 0px currentColor',
        'brutal': '4px 4px 0px 0px currentColor',
        'brutal-lg': '6px 6px 0px 0px currentColor',
        'brutal-xl': '8px 8px 0px 0px currentColor',
        /* Clay Inset Bevels */
        'clay-inset-light': 'inset 2px 2px 0px 0px rgba(255, 255, 255, 0.9), inset -2px -2px 0px 0px rgba(0, 0, 0, 0.06)',
        'clay-inset-dark': 'inset 1.5px 1.5px 0px 0px rgba(255, 255, 255, 0.15), inset -2px -2px 0px 0px rgba(0, 0, 0, 0.6)',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideInLeft: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        clayPress: {
          '0%': { transform: 'translate(0, 0)' },
          '100%': { transform: 'translate(2px, 2px)' },
        },
      },
      animation: {
        fadeIn: 'fadeIn 150ms cubic-bezier(0.16, 1, 0.3, 1)',
        slideInLeft: 'slideInLeft 200ms cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
};

export default config;
