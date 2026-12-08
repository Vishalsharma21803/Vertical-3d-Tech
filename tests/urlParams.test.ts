import { describe, expect, it } from 'vitest';
import { parseUntrustedUrlParams } from '@/schemas/urlParams.schema';

describe('parseUntrustedUrlParams', () => {
  it('parses valid configurator URL parameters cleanly with zero warnings', () => {
    const result = parseUntrustedUrlParams(
      '?size=8x8&frame=light_up_frame&sideWalls=1_double&halfWalls=set2_single&qty=5&rush=true&mode=3d&embed=true&parent_origin=https://shop.example.com'
    );

    expect(result.size).toBe('8x8');
    expect(result.frame).toBe('light_up_frame');
    expect(result.sideWalls).toBe('1_double');
    expect(result.halfWalls).toBe('set2_single');
    expect(result.quantity).toBe(5);
    expect(result.rushProduction).toBe(true);
    expect(result.mode).toBe('3d');
    expect(result.embed).toBe(true);
    expect(result.parentOrigin).toBe('https://shop.example.com');
    expect(result.warnings).toHaveLength(0);
  });

  it('rejects tampered/unsafe integer quantities using Number.isSafeInteger bounds', () => {
    const overflow = parseUntrustedUrlParams('?qty=9007199254740993999');
    expect(overflow.quantity).toBe(1);
    expect(overflow.warnings.length).toBeGreaterThan(0);

    const negative = parseUntrustedUrlParams('?qty=-5');
    expect(negative.quantity).toBe(1);
    expect(negative.warnings.length).toBeGreaterThan(0);

    const floatQty = parseUntrustedUrlParams('?qty=2.5');
    expect(floatQty.quantity).toBe(1);
    expect(floatQty.warnings.length).toBeGreaterThan(0);
  });

  it('reconciles mutually exclusive 3 side walls + half walls from manipulated URLs', () => {
    const result = parseUntrustedUrlParams('?sideWalls=3_single&halfWalls=set2_double');
    expect(result.sideWalls).toBe('3_single');
    expect(result.halfWalls).toBe('none');
    expect(result.warnings.some((w) => w.includes('Half walls'))).toBe(true);
  });

  it('rejects unsafe parent_origin protocols and marks parentOriginInvalid=true', () => {
    const result = parseUntrustedUrlParams('?parent_origin=javascript:alert(1)');
    expect(result.parentOrigin).toBeNull();
    expect(result.parentOriginInvalid).toBe(true);
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it('handles unknown enum values gracefully without crashing', () => {
    const result = parseUntrustedUrlParams('?size=99x99&frame=wooden&mode=vr');
    expect(result.size).toBe('6.5x6.5');
    expect(result.frame).toBe('standard_frame');
    expect(result.mode).toBe('2d');
    expect(result.warnings).toHaveLength(3);
  });
});
