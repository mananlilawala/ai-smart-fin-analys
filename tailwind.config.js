/** @type {import('tailwindcss').Config} */
/**
 * SmartFinance Design System — Unified Tailwind Configuration
 * Consumes pure CSS Custom Properties defined in `frontend/css/tokens.css`.
 * Single source of truth: Zero duplication between Tailwind utilities and pure CSS.
 */
module.exports = {
  darkMode: ['class', '[data-theme="dark"]'],
  content: [
    './frontend/**/*.{html,js,css}',
    './templates/**/*.html',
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
      /* ========================================================================
       * SEMANTIC UTILITY EXTENSIONS (Direct Role Mappings)
       * ======================================================================== */
      textColor: {
        primary: 'var(--color-text-primary)',
        secondary: 'var(--color-text-secondary)',
        tertiary: 'var(--color-text-tertiary)',
        disabled: 'var(--color-text-disabled)',
        inverse: 'var(--color-text-inverse)',
        brand: 'var(--color-text-brand)',
        'action-primary': 'var(--color-action-primary-text)',
        'action-secondary': 'var(--color-action-secondary-text)',
        'action-destructive': 'var(--color-action-destructive-text)',
        'status-success': 'var(--color-status-success-text)',
        'status-warning': 'var(--color-status-warning-text)',
        'status-error': 'var(--color-status-error-text)',
        'status-info': 'var(--color-status-info-text)',
      },
      backgroundColor: {
        canvas: 'var(--color-bg-canvas)',
        subtle: 'var(--color-bg-subtle)',
        muted: 'var(--color-bg-muted)',
        surface: {
          DEFAULT: 'var(--color-bg-surface)',
          raised: 'var(--color-bg-surface-raised)',
          sunken: 'var(--color-bg-surface-sunken)',
        },
        overlay: 'var(--color-bg-overlay)',
      },
      borderColor: {
        subtle: 'var(--color-border-subtle)',
        DEFAULT: 'var(--color-border-default)',
        strong: 'var(--color-border-strong)',
        interactive: 'var(--color-border-interactive)',
      },
      ringColor: {
        focus: 'var(--color-ring-focus)',
        offset: 'var(--color-ring-offset)',
      },

      /* ========================================================================
       * COLOR SYSTEM (Semantic Roles First, Primitive Palette Second)
       * ======================================================================== */
      colors: {
        /* Background & Surface Roles */
        canvas: 'var(--color-bg-canvas)',
        subtle: 'var(--color-bg-subtle)',
        muted: 'var(--color-bg-muted)',
        surface: {
          DEFAULT: 'var(--color-bg-surface)',
          raised: 'var(--color-bg-surface-raised)',
          sunken: 'var(--color-bg-surface-sunken)',
        },
        overlay: 'var(--color-bg-overlay)',

        /* Text & Content Roles */
        text: {
          primary: 'var(--color-text-primary)',
          secondary: 'var(--color-text-secondary)',
          tertiary: 'var(--color-text-tertiary)',
          disabled: 'var(--color-text-disabled)',
          inverse: 'var(--color-text-inverse)',
          brand: 'var(--color-text-brand)',
        },
        'text-primary': 'var(--color-text-primary)',
        'text-secondary': 'var(--color-text-secondary)',
        'text-tertiary': 'var(--color-text-tertiary)',
        'text-disabled': 'var(--color-text-disabled)',
        'text-inverse': 'var(--color-text-inverse)',
        'text-brand': 'var(--color-text-brand)',

        /* Border & Boundary Roles */
        border: {
          subtle: 'var(--color-border-subtle)',
          DEFAULT: 'var(--color-border-default)',
          strong: 'var(--color-border-strong)',
          interactive: 'var(--color-border-interactive)',
        },
        'border-subtle': 'var(--color-border-subtle)',
        'border-default': 'var(--color-border-default)',
        'border-strong': 'var(--color-border-strong)',
        'border-interactive': 'var(--color-border-interactive)',

        /* Ring & Focus Roles */
        ring: {
          focus: 'var(--color-ring-focus)',
          offset: 'var(--color-ring-offset)',
        },

        /* Interactive Action Roles */
        action: {
          primary: {
            DEFAULT: 'var(--color-action-primary-bg)',
            hover: 'var(--color-action-primary-hover)',
            active: 'var(--color-action-primary-active)',
            text: 'var(--color-action-primary-text)',
          },
          secondary: {
            DEFAULT: 'var(--color-action-secondary-bg)',
            hover: 'var(--color-action-secondary-hover)',
            active: 'var(--color-action-secondary-active)',
            text: 'var(--color-action-secondary-text)',
            border: 'var(--color-action-secondary-border)',
          },
          ghost: {
            hover: 'var(--color-action-ghost-hover)',
            text: 'var(--color-action-ghost-text)',
          },
          destructive: {
            DEFAULT: 'var(--color-action-destructive-bg)',
            hover: 'var(--color-action-destructive-hover)',
            active: 'var(--color-action-destructive-active)',
            text: 'var(--color-action-destructive-text)',
          },
        },

        /* Feedback Status Roles */
        status: {
          success: {
            bg: 'var(--color-status-success-bg)',
            surface: 'var(--color-status-success-surface)',
            border: 'var(--color-status-success-border)',
            text: 'var(--color-status-success-text)',
            icon: 'var(--color-status-success-icon)',
          },
          warning: {
            bg: 'var(--color-status-warning-bg)',
            surface: 'var(--color-status-warning-surface)',
            border: 'var(--color-status-warning-border)',
            text: 'var(--color-status-warning-text)',
            icon: 'var(--color-status-warning-icon)',
          },
          error: {
            bg: 'var(--color-status-error-bg)',
            surface: 'var(--color-status-error-surface)',
            border: 'var(--color-status-error-border)',
            text: 'var(--color-status-error-text)',
            icon: 'var(--color-status-error-icon)',
          },
          info: {
            bg: 'var(--color-status-info-bg)',
            surface: 'var(--color-status-info-surface)',
            border: 'var(--color-status-info-border)',
            text: 'var(--color-status-info-text)',
            icon: 'var(--color-status-info-icon)',
          },
        },

        /* Primitive 50–950 Scales (Tier 1) */
        neutral: {
          50: 'var(--color-neutral-50)',
          100: 'var(--color-neutral-100)',
          200: 'var(--color-neutral-200)',
          300: 'var(--color-neutral-300)',
          400: 'var(--color-neutral-400)',
          500: 'var(--color-neutral-500)',
          600: 'var(--color-neutral-600)',
          700: 'var(--color-neutral-700)',
          800: 'var(--color-neutral-800)',
          900: 'var(--color-neutral-900)',
          950: 'var(--color-neutral-950)',
        },
        brand: {
          50: 'var(--color-brand-50)',
          100: 'var(--color-brand-100)',
          200: 'var(--color-brand-200)',
          300: 'var(--color-brand-300)',
          400: 'var(--color-brand-400)',
          500: 'var(--color-brand-500)',
          600: 'var(--color-brand-600)',
          700: 'var(--color-brand-700)',
          800: 'var(--color-brand-800)',
          900: 'var(--color-brand-900)',
          950: 'var(--color-brand-950)',
        },
        success: {
          50: 'var(--color-success-50)',
          100: 'var(--color-success-100)',
          200: 'var(--color-success-200)',
          300: 'var(--color-success-300)',
          400: 'var(--color-success-400)',
          500: 'var(--color-success-500)',
          600: 'var(--color-success-600)',
          700: 'var(--color-success-700)',
          800: 'var(--color-success-800)',
          900: 'var(--color-success-900)',
          950: 'var(--color-success-950)',
        },
        warning: {
          50: 'var(--color-warning-50)',
          100: 'var(--color-warning-100)',
          200: 'var(--color-warning-200)',
          300: 'var(--color-warning-300)',
          400: 'var(--color-warning-400)',
          500: 'var(--color-warning-500)',
          600: 'var(--color-warning-600)',
          700: 'var(--color-warning-700)',
          800: 'var(--color-warning-800)',
          900: 'var(--color-warning-900)',
          950: 'var(--color-warning-950)',
        },
        error: {
          50: 'var(--color-error-50)',
          100: 'var(--color-error-100)',
          200: 'var(--color-error-200)',
          300: 'var(--color-error-300)',
          400: 'var(--color-error-400)',
          500: 'var(--color-error-500)',
          600: 'var(--color-error-600)',
          700: 'var(--color-error-700)',
          800: 'var(--color-error-800)',
          900: 'var(--color-error-900)',
          950: 'var(--color-error-950)',
        },
        info: {
          50: 'var(--color-info-50)',
          100: 'var(--color-info-100)',
          200: 'var(--color-info-200)',
          300: 'var(--color-info-300)',
          400: 'var(--color-info-400)',
          500: 'var(--color-info-500)',
          600: 'var(--color-info-600)',
          700: 'var(--color-info-700)',
          800: 'var(--color-info-800)',
          900: 'var(--color-info-900)',
          950: 'var(--color-info-950)',
        },
      },

      /* ========================================================================
       * TYPOGRAPHY SYSTEM
       * ======================================================================== */
      fontFamily: {
        sans: ['var(--font-sans)'],
        display: ['var(--font-display)'],
        mono: ['var(--font-mono)'],
      },
      fontSize: {
        '2xs': ['var(--font-size-2xs)', { lineHeight: 'var(--line-height-tight)' }],
        'xs':  ['var(--font-size-xs)',  { lineHeight: 'var(--line-height-tight)' }],
        'sm':  ['var(--font-size-sm)',  { lineHeight: 'var(--line-height-snug)' }],
        'base':['var(--font-size-base)',{ lineHeight: 'var(--line-height-normal)' }],
        'md':  ['var(--font-size-md)',  { lineHeight: 'var(--line-height-normal)' }],
        'lg':  ['var(--font-size-lg)',  { lineHeight: 'var(--line-height-snug)' }],
        'xl':  ['var(--font-size-xl)',  { lineHeight: 'var(--line-height-snug)' }],
        '2xl': ['var(--font-size-2xl)', { lineHeight: 'var(--line-height-tight)' }],
        '3xl': ['var(--font-size-3xl)', { lineHeight: 'var(--line-height-tight)' }],
        '4xl': ['var(--font-size-4xl)', { lineHeight: 'var(--line-height-tight)' }],
        '5xl': ['var(--font-size-5xl)', { lineHeight: 'var(--line-height-none)' }],
      },
      fontWeight: {
        light: 'var(--font-weight-light)',
        normal: 'var(--font-weight-regular)',
        medium: 'var(--font-weight-medium)',
        semibold: 'var(--font-weight-semibold)',
        bold: 'var(--font-weight-bold)',
        extrabold: 'var(--font-weight-extrabold)',
        black: 'var(--font-weight-black)',
      },
      lineHeight: {
        none: 'var(--line-height-none)',
        tight: 'var(--line-height-tight)',
        snug: 'var(--line-height-snug)',
        normal: 'var(--line-height-normal)',
        relaxed: 'var(--line-height-relaxed)',
        loose: 'var(--line-height-loose)',
      },
      letterSpacing: {
        tighter: 'var(--letter-spacing-tighter)',
        tight: 'var(--letter-spacing-tight)',
        normal: 'var(--letter-spacing-normal)',
        wide: 'var(--letter-spacing-wide)',
        wider: 'var(--letter-spacing-wider)',
        widest: 'var(--letter-spacing-widest)',
      },

      /* ========================================================================
       * SPACING SYSTEM (4px Modular Scale)
       * ======================================================================== */
      spacing: {
        '0': 'var(--space-0)',
        '0.5': 'var(--space-0-5)',
        '1': 'var(--space-1)',
        '1.5': 'var(--space-1-5)',
        '2': 'var(--space-2)',
        '2.5': 'var(--space-2-5)',
        '3': 'var(--space-3)',
        '3.5': 'var(--space-3-5)',
        '4': 'var(--space-4)',
        '5': 'var(--space-5)',
        '6': 'var(--space-6)',
        '7': 'var(--space-7)',
        '8': 'var(--space-8)',
        '9': 'var(--space-9)',
        '10': 'var(--space-10)',
        '12': 'var(--space-12)',
        '14': 'var(--space-14)',
        '16': 'var(--space-16)',
        '20': 'var(--space-20)',
        '24': 'var(--space-24)',
        '32': 'var(--space-32)',
      },

      /* ========================================================================
       * BORDER RADII
       * ======================================================================== */
      borderRadius: {
        'none': 'var(--radius-none)',
        'xs': 'var(--radius-xs)',
        'sm': 'var(--radius-sm)',
        'md': 'var(--radius-md)',
        'lg': 'var(--radius-lg)',
        'xl': 'var(--radius-xl)',
        '2xl': 'var(--radius-2xl)',
        'full': 'var(--radius-full)',
      },

      /* ========================================================================
       * ELEVATION / SHADOWS (Theme Adaptive via Custom Properties)
       * ======================================================================== */
      boxShadow: {
        '0': 'var(--elevation-0)',
        'xs': 'var(--elevation-xs)',
        'sm': 'var(--elevation-sm)',
        'md': 'var(--elevation-md)',
        'lg': 'var(--elevation-lg)',
        'xl': 'var(--elevation-xl)',
        'hover': 'var(--elevation-hover)',
        'inner': 'var(--elevation-inner)',
      },

      /* ========================================================================
       * MOTION (Durations & Easing Curves)
       * ======================================================================== */
      transitionDuration: {
        'instant': 'var(--motion-duration-instant)',
        'fast': 'var(--motion-duration-fast)',
        'normal': 'var(--motion-duration-normal)',
        'slow': 'var(--motion-duration-slow)',
        'deliberate': 'var(--motion-duration-deliberate)',
      },
      transitionTimingFunction: {
        'linear': 'var(--motion-ease-linear)',
        'standard': 'var(--motion-ease-standard)',
        'in': 'var(--motion-ease-in)',
        'out': 'var(--motion-ease-out)',
        'spring': 'var(--motion-ease-spring)',
        'bounce': 'var(--motion-ease-bounce)',
        'subtle': 'var(--motion-ease-subtle)',
      },

      /* ========================================================================
       * Z-INDEX SCALE
       * ======================================================================== */
      zIndex: {
        'deep': 'var(--z-deep)',
        'base': 'var(--z-base)',
        'raised': 'var(--z-raised)',
        'dropdown': 'var(--z-dropdown)',
        'sticky': 'var(--z-sticky)',
        'header': 'var(--z-header)',
        'drawer': 'var(--z-drawer)',
        'modal-backdrop': 'var(--z-modal-backdrop)',
        'modal': 'var(--z-modal)',
        'popover': 'var(--z-popover)',
        'toast': 'var(--z-toast)',
        'tooltip': 'var(--z-tooltip)',
        'max': 'var(--z-max)',
      },
    },
  },
  plugins: [],
};
