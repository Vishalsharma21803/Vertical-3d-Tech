import { describe, expect, it } from 'vitest';
import {
  areHalfWallsCompatible,
  canonicalizePricingRequest,
  reconcileWallOptions,
} from '@/utils/canonicalize';

describe('canonicalizePricingRequest & wall reconciliation', () => {
  it('generates identical cache keys for semantically equivalent requests', () => {
    const reqA = canonicalizePricingRequest({
      productId: 'Custom-Canopy-Tent ',
      size: '6.5x6.5',
      frame: 'standard_frame',
      sideWalls: 'none',
      halfWalls: 'none',
      rushProduction: false,
      quantity: 2,
      customizedPanels: ['right_valance', 'front_peak', 'front_peak'],
      customColorCount: 2,
      textLayerCount: 1,
      imageLayerCount: 0,
    });

    const reqB = canonicalizePricingRequest({
      productId: 'custom-canopy-tent',
      size: '6.5x6.5',
      frame: 'standard_frame',
      sideWalls: 'none',
      halfWalls: 'none',
      rushProduction: false,
      quantity: 2,
      customizedPanels: ['front_peak', 'right_valance'],
      customColorCount: 2,
      textLayerCount: 1,
      imageLayerCount: 0,
    });

    expect(reqA.cacheKey).toBe(reqB.cacheKey);
    expect(reqA.customizedPanels).toEqual(['front_peak', 'right_valance']);
  });

  it('enforces mutual exclusion between 3 full side walls and half walls', () => {
    expect(areHalfWallsCompatible('3_single')).toBe(false);
    expect(areHalfWallsCompatible('3_double')).toBe(false);
    expect(areHalfWallsCompatible('1_double')).toBe(true);

    const reconciled = reconcileWallOptions('3_double', 'set2_single');
    expect(reconciled.adjusted).toBe(true);
    expect(reconciled.halfWalls).toBe('none');
  });
});
