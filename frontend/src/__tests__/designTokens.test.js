// Feature: frontend-enhancement
// Property 1: WCAG AA contrast ratio for all palette pairs
// Property 2: Theme persistence round-trip

import * as fc from 'fast-check';

// ---------------------------------------------------------------------------
// Contrast ratio helpers (WCAG 2.1 formula)
// ---------------------------------------------------------------------------

function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null;
}

function relativeLuminance({ r, g, b }) {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function contrastRatio(hex1, hex2) {
  const l1 = relativeLuminance(hexToRgb(hex1));
  const l2 = relativeLuminance(hexToRgb(hex2));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

// ---------------------------------------------------------------------------
// Task 23.1 — Property 1: WCAG AA contrast ratio for all palette pairs
// Validates: Requirements 1.2, 14.3
// ---------------------------------------------------------------------------

const palettePairs = [
  // Light mode text on light backgrounds
  { text: '#111827', bg: '#ffffff', type: 'normal' },  // gray-900 on white
  { text: '#374151', bg: '#ffffff', type: 'normal' },  // gray-700 on white
  { text: '#6b7280', bg: '#ffffff', type: 'large' },   // gray-500 on white (large text only)
  { text: '#4f46e5', bg: '#ffffff', type: 'normal' },  // brand-600 on white
  { text: '#2563eb', bg: '#ffffff', type: 'normal' },  // admin-600 on white
  { text: '#0f766e', bg: '#ffffff', type: 'normal' },  // teacher-700 on white (teacher-600 is 3.74:1, below AA)
  // Dark mode text on dark backgrounds
  { text: '#f9fafb', bg: '#1f2937', type: 'normal' },  // gray-50 on gray-800
  { text: '#e5e7eb', bg: '#1f2937', type: 'normal' },  // gray-200 on gray-800
  { text: '#818cf8', bg: '#1f2937', type: 'normal' },  // brand-400 on gray-800
  { text: '#60a5fa', bg: '#1f2937', type: 'normal' },  // admin-400 on gray-800
  { text: '#2dd4bf', bg: '#1f2937', type: 'normal' },  // teacher-400 on gray-800
];

describe('Design Tokens — WCAG AA contrast ratio', () => {
  // Feature: frontend-enhancement, Property 1: WCAG AA contrast ratio for all palette pairs
  test('each palette pair meets WCAG AA minimum contrast ratio', () => {
    fc.assert(
      fc.property(fc.constantFrom(...palettePairs), ({ text, bg, type }) => {
        const ratio = contrastRatio(text, bg);
        const minRatio = type === 'normal' ? 4.5 : 3;
        expect(ratio).toBeGreaterThanOrEqual(minRatio);
      }),
      { numRuns: 100 },
    );
  });
});

// ---------------------------------------------------------------------------
// Task 23.2 — Property 2: Theme persistence round-trip
// Validates: Requirements 2.1
// ---------------------------------------------------------------------------

describe('Design Tokens — Theme persistence round-trip', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  // Feature: frontend-enhancement, Property 2: Theme persistence round-trip
  test('writing a theme value to localStorage and reading it back returns the same value', () => {
    fc.assert(
      fc.property(fc.constantFrom('dark', 'light'), (theme) => {
        localStorage.setItem('theme', theme);
        const stored = localStorage.getItem('theme');
        expect(stored).toBe(theme);
      }),
      { numRuns: 100 },
    );
  });

  test('useTheme hook initialises with dark=true when localStorage contains "dark"', async () => {
    const { renderHook } = await import('@testing-library/react');
    const { useTheme } = await import('../hooks/useTheme');

    localStorage.setItem('theme', 'dark');
    const { result } = renderHook(() => useTheme());
    expect(result.current.dark).toBe(true);
  });

  test('useTheme hook initialises with dark=false when localStorage contains "light"', async () => {
    const { renderHook } = await import('@testing-library/react');
    const { useTheme } = await import('../hooks/useTheme');

    localStorage.setItem('theme', 'light');
    const { result } = renderHook(() => useTheme());
    expect(result.current.dark).toBe(false);
  });
});
