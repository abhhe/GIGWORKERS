import { describe, expect, it } from 'vitest';
import { translations } from '../i18n/translations';

describe('KAAM-SETU Frontend Translations & Accessibility Parity', () => {
  it('supports en, hi, and te with identical key coverage', () => {
    const enKeys = Object.keys(translations.en).sort();
    const hiKeys = Object.keys(translations.hi).sort();
    const teKeys = Object.keys(translations.te).sort();

    expect(hiKeys).toEqual(enKeys);
    expect(teKeys).toEqual(enKeys);
  });

  it('has non-empty translated strings for every key in en, hi, and te', () => {
    for (const lang of ['en', 'hi', 'te'] as const) {
      for (const [key, value] of Object.entries(translations[lang])) {
        expect(value.trim().length, `${lang}.${key} should not be empty`).toBeGreaterThan(0);
      }
    }
  });
});
