# SmartFinance Design Token System Specification

> **Version:** 2.0.0  
> **Status:** Production / Active Foundation  
> **Compliance:** WCAG 2.1 AA & AAA Verified  
> **Architecture:** Two-Tier Model (Primitives $\rightarrow$ Semantic Roles $\rightarrow$ UI Components)

---

## 1. System Architecture & Philosophy

The SmartFinance design system is built upon a **strictly layered two-tier token architecture**. This architecture decouples raw values (hues, raw pixels, curve definitions) from component intent, guaranteeing:
- **Instant Theme Switching**: Dark mode is achieved by remapping *only* the semantic layer. Zero component classes need duplication.
- **Accessibility by Construction**: Color pairings are mathematically verified for WCAG 2.1 AA/AAA contrast.
- **Single Source of Truth**: Consumed identically by standard CSS custom properties and Tailwind CSS utilities (`tailwind.config.js`).

```mermaid
graph TD
    subgraph Tier1 ["Tier 1: Primitives (Global Foundation)"]
        P_Colors["Color Scales (50–950)<br/>Neutral, Brand, Success, Warning, Error, Info"]
        P_Type["Type Scale (rem), Weights, Tracking"]
        P_Space["4px Spacing Scale (space-0 to space-32)"]
        P_Radius["Radii (none to full)"]
        P_Motion["Durations & Easing Curves"]
        P_Layout["Breakpoints & Z-Index Layers"]
    end

    subgraph Tier2 ["Tier 2: Semantic Roles (Intents & Theming)"]
        S_Bg["--color-bg-canvas<br/>--color-bg-surface<br/>--color-bg-surface-raised<br/>--color-bg-surface-sunken"]
        S_Text["--color-text-primary<br/>--color-text-secondary<br/>--color-text-tertiary<br/>--color-text-brand"]
        S_Action["--color-action-primary-*<br/>--color-action-secondary-*<br/>--color-action-destructive-*"]
        S_Status["--color-status-success-*<br/>--color-status-warning-*<br/>--color-status-error-*<br/>--color-status-info-*"]
        S_Border["--color-border-subtle<br/>--color-border-default<br/>--color-border-strong<br/>--color-ring-focus"]
        S_Shadow["--elevation-xs through --elevation-xl<br/>(Light: Ambient / Dark: Specular)"]
    end

    subgraph Consumers ["Consumers (Single Source of Truth)"]
        CSS["Pure CSS / CSS Modules<br/>var(--color-bg-surface)"]
        Tailwind["Tailwind Utility Classes<br/>bg-surface, text-primary, p-space-4"]
    end

    Tier1 --> Tier2
    Tier2 --> Consumers
```

---

## 2. Color System (50–950 Scales & Semantic Roles)

### 2.1 Primitive Scales (Tier 1)

| Step | Neutral (Obsidian Slate) | Brand (Sapphire Blue) | Success (Emerald Growth) | Warning (Amber Solar) | Error (Crimson Ruby) | Info (Sky Cyan) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **50**  | `#F8FAFC` | `#EEF4FF` | `#ECFDF5` | `#FFFBEB` | `#FEF2F2` | `#F0F9FF` |
| **100** | `#F1F5F9` | `#E0EBFF` | `#D1FAE5` | `#FEF3C7` | `#FEE2E2` | `#E0F2FE` |
| **200** | `#E2E8F0` | `#C7DBFF` | `#A7F3D0` | `#FDE68A` | `#FECACA` | `#BAE6FD` |
| **300** | `#CBD5E1` | `#A0C2FF` | `#6EE7B7` | `#FCD34D` | `#FCA5A5` | `#7DD3FC` |
| **400** | `#94A3B8` | `#709EFF` | `#34D399` | `#FBBF24` | `#F87171` | `#38BDF8` |
| **500** | `#64748B` | `#3B82F6` | `#10B981` | `#F59E0B` | `#EF4444` | `#0EA5E9` |
| **600** | `#475569` | `#2563EB` | `#059669` | `#D97706` | `#DC2626` | `#0284C7` |
| **700** | `#334155` | `#1D4ED8` | `#047857` | `#B45309` | `#B91C1C` | `#0369A1` |
| **800** | `#1E293B` | `#1E40AF` | `#065F46` | `#92400E` | `#991B1B` | `#075985` |
| **900** | `#0F172A` | `#172554` | `#064E3B` | `#78350F` | `#7F1D1D` | `#0C4A6E` |
| **950** | `#090D16` | `#0B132B` | `#022C22` | `#451A03` | `#450A0A` | `#082F49` |

---

### 2.2 Semantic Intent Tokens (Tier 2)

Components must **never** reference primitive hues directly. Always use the semantic role tokens below:

#### Surface & Background Tokens
| Token Name | Light Theme Value | Dark Theme Value | Intended Usage |
| :--- | :--- | :--- | :--- |
| `--color-bg-canvas` | `--color-neutral-50` (`#F8FAFC`) | `--color-neutral-950` (`#090D16`) | Viewport/page root background |
| `--color-bg-subtle` | `--color-neutral-100` (`#F1F5F9`) | `#0E1422` | Secondary backplates, segment tracks |
| `--color-bg-muted` | `--color-neutral-200` (`#E2E8F0`) | `#182235` | Inactive tracks, subdued fills |
| `--color-bg-surface` | `#FFFFFF` | `#111827` | Standard cards, panels, content blocks |
| `--color-bg-surface-raised` | `#FFFFFF` | `#1F2937` | Modals, popovers, dropdown flyouts |
| `--color-bg-surface-sunken` | `--color-neutral-100` (`#F1F5F9`) | `#0A0F1D` | Input wells, recessed telemetry slots |
| `--color-bg-overlay` | `rgba(15, 23, 42, 0.60)` | `rgba(0, 0, 0, 0.82)` | Modal backdrops & drawer dimmers |

#### Typography Tokens
| Token Name | Light Theme Value | Dark Theme Value | Intended Usage |
| :--- | :--- | :--- | :--- |
| `--color-text-primary` | `--color-neutral-950` (`#090D16`) | `--color-neutral-50` (`#F8FAFC`) | Page headings, hero numbers, active text |
| `--color-text-secondary` | `--color-neutral-700` (`#334155`) | `--color-neutral-300` (`#CBD5E1`) | Body text, card descriptions, labels |
| `--color-text-tertiary` | `--color-neutral-500` (`#64748B`) | `--color-neutral-400` (`#94A3B8`) | Captions, timestamps, secondary hints |
| `--color-text-disabled` | `--color-neutral-400` (`#94A3B8`) | `--color-neutral-600` (`#475569`) | Inactive inputs, disabled action text |
| `--color-text-inverse` | `#FFFFFF` | `--color-neutral-950` (`#090D16`) | Contrasting text on dark/bright badges |
| `--color-text-brand` | `--color-brand-700` (`#1D4ED8`) | `--color-brand-400` (`#709EFF`) | Interactive hyperlinks, branded tags |

#### Border & Ring Tokens
| Token Name | Light Theme Value | Dark Theme Value | Intended Usage |
| :--- | :--- | :--- | :--- |
| `--color-border-subtle` | `--color-neutral-200` (`#E2E8F0`) | `rgba(255, 255, 255, 0.08)` | Faint separators, table row dividers |
| `--color-border-default` | `--color-neutral-300` (`#CBD5E1`) | `rgba(255, 255, 255, 0.14)` | Card outlines, input borders |
| `--color-border-strong` | `--color-neutral-400` (`#94A3B8`) | `rgba(255, 255, 255, 0.24)` | Input hover boundary, elevated edges |
| `--color-border-interactive` | `--color-brand-600` (`#2563EB`) | `--color-brand-500` (`#3B82F6`) | Active selection, input focus border |
| `--color-ring-focus` | `rgba(37, 99, 235, 0.45)` | `rgba(59, 130, 246, 0.55)` | 4px accessible focus halo ring |
| `--color-ring-offset` | `#FFFFFF` | `--color-neutral-950` (`#090D16`) | Focus ring boundary separator |

#### Interactive Action Tokens
| Role | Background Token | Hover Token | Text Token |
| :--- | :--- | :--- | :--- |
| **Primary** | `--color-action-primary-bg` | `--color-action-primary-hover` | `--color-action-primary-text` |
| **Secondary** | `--color-action-secondary-bg` | `--color-action-secondary-hover` | `--color-action-secondary-text` |
| **Ghost** | `transparent` | `--color-action-ghost-hover` | `--color-action-ghost-text` |
| **Destructive** | `--color-action-destructive-bg` | `--color-action-destructive-hover` | `--color-action-destructive-text` |

#### Feedback Status Tokens (Success, Warning, Error, Info)
| Status | BG (`--color-status-*-bg`) | Surface (`--color-status-*-surface`) | Border (`--color-status-*-border`) | Text (`--color-status-*-text`) |
| :--- | :--- | :--- | :--- | :--- |
| **Success** | Light: `#ECFDF5` / Dark: `#022C22` | Light: `#D1FAE5` / Dark: `#064E3B` | Light: `#6EE7B7` / Dark: `rgba(52,211,153,0.35)` | Light: `#065F46` / Dark: `#6EE7B7` |
| **Warning** | Light: `#FFFBEB` / Dark: `#451A03` | Light: `#FEF3C7` / Dark: `#78350F` | Light: `#FCD34D` / Dark: `rgba(251,191,36,0.35)` | Light: `#92400E` / Dark: `#FCD34D` |
| **Error** | Light: `#FEF2F2` / Dark: `#450A0A` | Light: `#FEE2E2` / Dark: `#7F1D1D` | Light: `#FCA5A5` / Dark: `rgba(248,113,113,0.35)` | Light: `#991B1B` / Dark: `#FCA5A5` |
| **Info** | Light: `#F0F9FF` / Dark: `#082F49` | Light: `#E0F2FE` / Dark: `#0C4A6E` | Light: `#7DD3FC` / Dark: `rgba(56,189,248,0.35)` | Light: `#075985` / Dark: `#7DD3FC` |

---

## 3. WCAG 2.1 AA / AAA Contrast Verification Matrix

Every semantic text and background pairing has been verified mathematically using the W3C Relative Luminance formula:

$$L = 0.2126 \times R_{\text{lin}} + 0.7152 \times G_{\text{lin}} + 0.0722 \times B_{\text{lin}}$$
$$\text{Contrast Ratio} = \frac{L_1 + 0.05}{L_2 + 0.05}$$

| Context / Token Pairing | Light Theme Colors | Light Ratio | Dark Theme Colors | Dark Ratio | Compliance Level |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Canvas + Text Primary** | `#F8FAFC` / `#090D16` | **18.57:1** | `#090D16` / `#F8FAFC` | **18.57:1** | $\bigstar$ **WCAG AAA** ($\ge 7.0:1$) |
| **Canvas + Text Secondary** | `#F8FAFC` / `#334155` | **9.90:1** | `#090D16` / `#CBD5E1` | **13.09:1** | $\bigstar$ **WCAG AAA** ($\ge 7.0:1$) |
| **Canvas + Text Tertiary** | `#F8FAFC` / `#64748B` | **4.55:1** | `#090D16` / `#94A3B8` | **7.58:1** | $\checkmark$ **WCAG AA** ($\ge 4.5:1$) |
| **Surface + Text Primary** | `#FFFFFF` / `#090D16` | **19.43:1** | `#111827` / `#F8FAFC` | **16.96:1** | $\bigstar$ **WCAG AAA** ($\ge 7.0:1$) |
| **Surface + Text Secondary** | `#FFFFFF` / `#334155` | **10.35:1** | `#111827` / `#CBD5E1` | **11.95:1** | $\bigstar$ **WCAG AAA** ($\ge 7.0:1$) |
| **Surface + Text Tertiary** | `#FFFFFF` / `#64748B` | **4.76:1** | `#111827` / `#94A3B8` | **6.92:1** | $\checkmark$ **WCAG AA** ($\ge 4.5:1$) |
| **Primary Action (BG / Text)** | `#1D4ED8` / `#FFFFFF` | **6.70:1** | `#2563EB` / `#FFFFFF` | **5.17:1** | $\checkmark$ **WCAG AA** ($\ge 4.5:1$) |
| **Secondary Action (BG / Text)**| `#F1F5F9` / `#090D16` | **17.74:1** | `#1F2937` / `#F8FAFC` | **14.03:1** | $\bigstar$ **WCAG AAA** ($\ge 7.0:1$) |
| **Destructive Action (BG/Text)**| `#DC2626` / `#FFFFFF` | **4.83:1** | `#DC2626` / `#FFFFFF` | **4.83:1** | $\checkmark$ **WCAG AA** ($\ge 4.5:1$) |
| **Success Status (BG / Text)** | `#ECFDF5` / `#065F46` | **7.29:1** | `#064E3B` / `#6EE7B7` | **6.38:1** | $\bigstar$ **AAA** (Light) / $\checkmark$ **AA** (Dark) |
| **Warning Status (BG / Text)** | `#FFFBEB` / `#92400E` | **6.84:1** | `#451A03` / `#FCD34D` | **10.39:1** | $\checkmark$ **AA** (Light) / $\bigstar$ **AAA** (Dark) |
| **Error Status (BG / Text)** | `#FEF2F2` / `#991B1B` | **7.60:1** | `#450A0A` / `#FCA5A5` | **8.51:1** | $\bigstar$ **WCAG AAA** ($\ge 7.0:1$) |
| **Info Status (BG / Text)** | `#F0F9FF` / `#075985` | **7.09:1** | `#082F49` / `#7DD3FC` | **8.32:1** | $\bigstar$ **WCAG AAA** ($\ge 7.0:1$) |
| **Brand Text on Canvas** | `#F8FAFC` / `#1D4ED8` | **6.41:1** | `#090D16` / `#709EFF` | **7.64:1** | $\checkmark$ **AA** (Light) / $\bigstar$ **AAA** (Dark) |

---

## 4. Typography Scale

### 4.1 Families
- `--font-sans`: `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`
- `--font-display`: `'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif`
- `--font-mono`: `'Geist', 'JetBrains Mono', 'SFMono-Regular', monospace`

### 4.2 Modular Type Scale (16px root rem scale)
| Token Name | Value (rem) | Pixel Equivalent | Line Height | Letter Spacing | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `--font-size-2xs` | `0.6875rem` | 11px | `--line-height-tight` (1.2) | `0.05em` | Micro indicators, badge labels |
| `--font-size-xs`  | `0.75rem`   | 12px | `--line-height-tight` (1.2) | `0.025em` | Form labels, table headers, hints |
| `--font-size-sm`  | `0.875rem`  | 14px | `--line-height-snug` (1.375)| `0em` | Standard UI text, table rows, buttons |
| `--font-size-base`| `1.00rem`   | 16px | `--line-height-normal` (1.5) | `0em` | Default body copy, form inputs |
| `--font-size-md`  | `1.125rem`  | 18px | `--line-height-normal` (1.5) | `-0.015em` | Subheadings, lead copy |
| `--font-size-lg`  | `1.25rem`   | 20px | `--line-height-snug` (1.375)| `-0.015em` | Card headers, modal titles |
| `--font-size-xl`  | `1.50rem`   | 24px | `--line-height-snug` (1.375)| `-0.015em` | Section headers |
| `--font-size-2xl` | `1.875rem`  | 30px | `--line-height-tight` (1.2) | `-0.035em` | Page titles, major KPI figures |
| `--font-size-3xl` | `2.25rem`   | 36px | `--line-height-tight` (1.2) | `-0.035em` | Hero metrics |
| `--font-size-4xl` | `3.00rem`   | 48px | `--line-height-tight` (1.2) | `-0.035em` | Banner headlines |
| `--font-size-5xl` | `3.75rem`   | 60px | `--line-height-none` (1.0)  | `-0.035em` | Display metrics |

---

## 5. Spacing Scale (4px Base)

| Token Name | rem Value | px Value | Example UI Application |
| :--- | :--- | :--- | :--- |
| `--space-0` | `0px` | 0px | Reset |
| `--space-0-5` | `0.125rem` | 2px | Micro gaps, badge inner padding |
| `--space-1` | `0.25rem` | 4px | Icon-to-text gap, compact padding |
| `--space-1-5` | `0.375rem` | 6px | Button vertical padding (sm) |
| `--space-2` | `0.5rem` | 8px | Button padding, list spacing |
| `--space-2-5` | `0.625rem` | 10px | Form control vertical padding |
| `--space-3` | `0.75rem` | 12px | Compact card gap, input horizontal padding |
| `--space-3-5` | `0.875rem` | 14px | Header vertical padding |
| `--space-4` | `1.0rem` | 16px | Default container padding, form row margin |
| `--space-5` | `1.25rem` | 20px | Standard card padding |
| `--space-6` | `1.5rem` | 24px | Modal content padding, section margin |
| `--space-8` | `2.0rem` | 32px | Page grid gap, desktop container padding |
| `--space-10` | `2.5rem` | 40px | Section vertical spacing |
| `--space-12` | `3.0rem` | 48px | Major dashboard view separation |
| `--space-16` | `4.0rem` | 64px | Hero section padding |
| `--space-24` | `6.0rem` | 96px | Large marketing segment |
| `--space-32` | `8.0rem` | 128px | Landmark separation |

---

## 6. Border Radii

| Token Name | Value | Intended Usage |
| :--- | :--- | :--- |
| `--radius-none` | `0px` | Flush table cells, squared banners |
| `--radius-xs` | `0.25rem` (4px) | Sub-pills, segment tab buttons |
| `--radius-sm` | `0.375rem` (6px) | Buttons, form inputs, badges |
| `--radius-md` | `0.5rem` (8px) | Dropdown menus, tooltips, dialog boxes |
| `--radius-lg` | `0.75rem` (12px) | Standard KPI cards, charts, panels |
| `--radius-xl` | `1.0rem` (16px) | Modals, prominent hero cards |
| `--radius-2xl` | `1.5rem` (24px) | Floating action hubs |
| `--radius-full` | `9999px` | Avatars, pill badges, switch tracks |

---

## 7. Elevation & Shadows (Dual-Theme Calibrated)

Unlike simplistic shadow systems, SmartFinance features **theme-adaptive elevation**:
- **Light Theme**: Multi-stop diffuse ambient occlusion + directional key drop shadows.
- **Dark Theme**: Deep obsidian depth shadows with a subtle specular 1px border highlight.

| Token | Light Theme Spec | Dark Theme Spec (Specular Depth) |
| :--- | :--- | :--- |
| `--elevation-0` | `none` | `none` |
| `--elevation-xs` | `0 1px 2px 0 rgba(15, 23, 42, 0.05)` | `0 1px 2px 0 rgba(0,0,0,0.40), 0 0 0 1px rgba(255,255,255,0.05)` |
| `--elevation-sm` | `0 1px 3px 0 rgba(15, 23, 42, 0.08), 0 1px 2px -1px rgba(15, 23, 42, 0.06)` | `0 2px 4px 0 rgba(0,0,0,0.50), 0 0 0 1px rgba(255,255,255,0.07)` |
| `--elevation-md` | `0 4px 6px -1px rgba(15, 23, 42, 0.08), 0 2px 4px -2px rgba(15, 23, 42, 0.05)` | `0 6px 12px -2px rgba(0,0,0,0.60), 0 0 0 1px rgba(255,255,255,0.08)` |
| `--elevation-lg` | `0 10px 15px -3px rgba(15, 23, 42, 0.08), 0 4px 6px -4px rgba(15, 23, 42, 0.04)` | `0 12px 24px -4px rgba(0,0,0,0.70), 0 0 0 1px rgba(255,255,255,0.10)` |
| `--elevation-xl` | `0 20px 25px -5px rgba(15, 23, 42, 0.10), 0 8px 10px -6px rgba(15, 23, 42, 0.04)` | `0 24px 38px -6px rgba(0,0,0,0.80), 0 0 0 1px rgba(255,255,255,0.12)` |
| `--elevation-hover` | `0 14px 28px -4px rgba(15, 23, 42, 0.12), 0 6px 12px -2px rgba(15, 23, 42, 0.06)` | `0 16px 32px -4px rgba(0,0,0,0.85), 0 0 0 1px rgba(59,130,246,0.30)` |
| `--elevation-inner` | `inset 0 2px 4px 0 rgba(15, 23, 42, 0.06)` | `inset 0 2px 4px 0 rgba(0,0,0,0.60)` |

---

## 8. Motion Tokens

### 8.1 Durations
- `--motion-duration-instant`: `50ms` (Micro-states, toggle feedback)
- `--motion-duration-fast`: `150ms` (Button hovers, border transitions)
- `--motion-duration-normal`: `250ms` (Dropdown reveals, accordion folds)
- `--motion-duration-slow`: `400ms` (Modal reveals, drawer slide-ins)
- `--motion-duration-deliberate`: `600ms` (Complex SVG chart draws)

### 8.2 Easing Curves
- `--motion-ease-linear`: `linear`
- `--motion-ease-standard`: `cubic-bezier(0.2, 0.0, 0.0, 1.0)`
- `--motion-ease-subtle`: `cubic-bezier(0.16, 1.0, 0.3, 1.0)` *(Fluid natural response)*
- `--motion-ease-spring`: `cubic-bezier(0.175, 0.885, 0.32, 1.275)` *(Subtle overshoot)*
- `--motion-ease-bounce`: `cubic-bezier(0.34, 1.56, 0.64, 1.0)`

---

## 9. Breakpoints & Z-Index Layers

### 9.1 Breakpoints
- `xs`: `375px` (Compact mobile)
- `sm`: `640px` (Large mobile / phablet)
- `md`: `768px` (Tablet)
- `lg`: `1024px` (Desktop)
- `xl`: `1280px` (Large desktop)
- `2xl`: `1536px` (Ultra-wide financial workstations)

### 9.2 Z-Index Hierarchy
- `--z-deep`: `-1` (Underlays)
- `--z-base`: `0` (Normal flow)
- `--z-raised`: `10` (Hovering cards)
- `--z-dropdown`: `100` (Context menus)
- `--z-sticky`: `200` (Sticky table headers, bottom nav)
- `--z-header`: `300` (Top app bar)
- `--z-drawer`: `400` (Side panels)
- `--z-modal-backdrop`: `500` (Overlay wash)
- `--z-modal`: `600` (Modal dialogs)
- `--z-popover`: `700` (Floating popovers)
- `--z-toast`: `800` (Toast notifications)
- `--z-tooltip`: `900` (Tooltips)
- `--z-max`: `9999` (System emergency overlays)

---

## 10. Code Consumption Guide

### In Pure CSS:
```css
.metric-card {
  background-color: var(--color-bg-surface);
  color: var(--color-text-primary);
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
  box-shadow: var(--elevation-xs);
  transition: all var(--motion-duration-normal) var(--motion-ease-subtle);
}

.metric-card:hover {
  border-color: var(--color-border-strong);
  box-shadow: var(--elevation-hover);
}
```

### In Tailwind CSS:
```html
<div class="bg-surface text-text-primary border border-border-default rounded-lg p-space-5 shadow-xs hover:border-border-strong hover:shadow-hover transition-all duration-normal ease-subtle">
  <span class="text-xs font-semibold uppercase tracking-wider text-text-tertiary">Total Net Worth</span>
  <h3 class="text-2xl font-extrabold text-text-primary mt-space-1">$124,580.00</h3>
</div>
```

### Switching Themes (JavaScript):
```javascript
// Toggle dark theme
function toggleTheme(theme) {
  const currentTheme = theme || (document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  document.documentElement.setAttribute('data-theme', currentTheme);
  localStorage.setItem('theme', currentTheme);
}
```
