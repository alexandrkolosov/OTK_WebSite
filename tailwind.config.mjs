/** @type {import('tailwindcss').Config} */

/* Theme extension for «Магистраль». Every value here mirrors a token defined in
   src/styles/global.css — that file is the source of truth and carries the one
   contrast table; this file only makes the same values reachable from Tailwind
   utilities (bg-sig, text-ink-70, border-hair, …). Literal hex is used rather
   than var(--mg-…) so utilities keep working inside Tailwind's colour helpers
   (opacity modifiers, gradients). Keep the two files in step. */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,ts,tsx,md,mdx}'],
  theme: {
    extend: {
      colors: {
        paper: { DEFAULT: '#F2F0EA', 2: '#E9E6DE' },
        ink: { DEFAULT: '#1B1E24', deep: '#20242B', 70: '#4A4F58' },
        sig: { DEFAULT: '#0A4FA6', hi: '#0C59BA', lift: '#4A90E2', tint: '#78AEEA' },
        hair: '#8C8677',
        'on-ink': { DEFAULT: '#F2F0EA', 70: '#A2A8B0' },
        'on-sig': { DEFAULT: '#FFFFFF', 70: '#CFE0F5' },

        /* ── TRANSITIONAL ────────────────────────────────────────────────────
           Names the not-yet-migrated pages still use, re-pointed at the
           «Магистраль» palette so those pages render in the new system while
           they wait for phase 2. Delete with the matching block in
           global.css once the last page is migrated. */
        bg: '#F2F0EA',
        surface: '#F2F0EA',
        field: '#E9E6DE',
        text: '#1B1E24',
        divider: 'rgba(27,30,36,0.16)',
        'divider-strong': '#8C8677',
        accent: {
          DEFAULT: '#0A4FA6',
          100: '#E7EFF9',
          200: '#CFE0F5',
          300: '#78AEEA',
          400: '#4A90E2',
          500: '#1E6FCB',
          600: '#0C59BA',
          700: '#0A4FA6',
          800: '#083D80',
          900: '#20242B',
        },
        'accent-2': '#4A90E2',
        danger: '#A6413A',
      },
      fontFamily: {
        heading: ['"PT Sans"', '"Inter"', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
        body: ['"Inter"', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
      fontSize: {
        display: ['clamp(36px, 5.6vw, 78px)', { lineHeight: '1.12', letterSpacing: '-0.005em' }],
        stat: ['clamp(42px, 5.2vw, 78px)', { lineHeight: '1.04', letterSpacing: '-0.012em' }],
        numeral: ['clamp(28px, 3.4vw, 50px)', { lineHeight: '0.94', letterSpacing: '-0.02em' }],
        h2: ['clamp(26px, 3.2vw, 46px)', { lineHeight: '1.16', letterSpacing: '-0.008em' }],
        row: ['clamp(20px, 2.1vw, 30px)', { lineHeight: '1.2', letterSpacing: '-0.005em' }],
        h3: ['clamp(19px, 1.7vw, 23px)', { lineHeight: '1.22', letterSpacing: '-0.005em' }],
        lead: ['clamp(17px, 1.35vw, 20px)', { lineHeight: '1.6' }],
        micro: ['12px', { lineHeight: '1.4', letterSpacing: '0.13em' }],
      },
      /* the rule-thickness scale, as border widths */
      borderWidth: { rule: '1px', 'rule-2': '2px', 'rule-3': '3px', 'rule-4': '4px' },
      /* radius is a rule, not a mood: 0 for structure, ctl for controls,
         panel for things that genuinely float. There is no pill. */
      borderRadius: {
        ctl: '10px',
        panel: '14px',
        /* transitional aliases */
        ds: '10px',
        'ds-sm': '10px',
        'ds-lg': '14px',
      },
      boxShadow: {
        'lift-1': '0 1px 2px rgba(15,17,21,0.05), 0 8px 20px rgba(15,17,21,0.07)',
        'lift-2': '0 2px 4px rgba(15,17,21,0.07), 0 16px 38px rgba(15,17,21,0.12)',
      },
      maxWidth: {
        container: '1360px',
      },
      spacing: {
        gut: 'clamp(20px, 4vw, 56px)',
        sec: 'clamp(76px, 9vw, 152px)',
        'sec-ink': 'clamp(92px, 10.4vw, 176px)',
      },
      transitionTimingFunction: {
        mg: 'cubic-bezier(0.33, 1, 0.68, 1)',
      },
    },
  },
  plugins: [],
};
