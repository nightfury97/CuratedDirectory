/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: 'var(--color-paper)',
        'paper-2': 'var(--color-paper-2)',
        rule: 'var(--color-rule)',
        neutral: 'var(--color-neutral)',
        muted: 'var(--color-muted)',
        ink: 'var(--color-ink)',
        accent: 'var(--color-accent)',
        focus: 'var(--color-focus)',
      },
      fontFamily: {
        display: 'var(--font-display)',
        body: 'var(--font-body)',
        outlier: 'var(--font-outlier)',
      },
      spacing: {
        '3xs': 'var(--space-3xs)',
        '2xs': 'var(--space-2xs)',
        xs: 'var(--space-xs)',
        sm: 'var(--space-sm)',
        md: 'var(--space-md)',
        lg: 'var(--space-lg)',
        xl: 'var(--space-xl)',
        '2xl': 'var(--space-2xl)',
        '3xl': 'var(--space-3xl)',
        '4xl': 'var(--space-4xl)',
      },
    },
  },
  plugins: [],
}
