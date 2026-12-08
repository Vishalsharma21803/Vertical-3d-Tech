import { describe, expect, it } from 'vitest';
import {
  findNearestPantone,
  normalizeHexColor,
  resolvePantoneOrHex,
} from '@/utils/color';

describe('color & Pantone matcher utilities', () => {
  it('normalizes 3-digit and 6-digit hex inputs', () => {
    expect(normalizeHexColor('#FFF')).toBe('#ffffff');
    expect(normalizeHexColor('F1B241')).toBe('#f1b241');
    expect(normalizeHexColor('not-a-color')).toBeNull();
  });

  it('matches Pantone Coated codes case-insensitively with or without prefix', () => {
    const m1 = resolvePantoneOrHex('185 C');
    const m2 = resolvePantoneOrHex('Pantone 185 c');
    const m3 = resolvePantoneOrHex('185');
    expect(m1?.hex).toBe('#e4002b');
    expect(m2?.hex).toBe('#e4002b');
    expect(m3?.hex).toBe('#e4002b');
    expect(m1?.pantone.name).toBe('Pantone 185 C');
  });

  it('finds nearest Pantone match for arbitrary hex values', () => {
    const goldMatch = findNearestPantone('#f1b241');
    expect(goldMatch.name).toBe('Pantone 143 C');

    const blackMatch = findNearestPantone('#18181b');
    expect(blackMatch.name).toBe('Pantone Black 6 C');
  });
});
