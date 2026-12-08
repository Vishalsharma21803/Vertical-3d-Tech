import { describe, expect, it } from 'vitest';
import {
  PricingService,
  PricingServiceError,
  PricingValidationError,
} from '@/services/pricingService';
import type { PricingRequestInput } from '@/types/pricing';

const BASE_REQ: PricingRequestInput = {
  productId: 'custom-canopy-tent',
  size: '6.5x6.5',
  frame: 'standard_frame',
  sideWalls: 'none',
  halfWalls: 'none',
  rushProduction: false,
  quantity: 1,
  customizedPanels: [],
  customColorCount: 1,
  textLayerCount: 0,
  imageLayerCount: 0,
};

describe('PricingService', () => {
  it('calculates base, variant, customization, rush, and volume discount pricing accurately', async () => {
    const svc = new PricingService({ latencyMs: 0 });
    const quote = await svc.getQuote({
      ...BASE_REQ,
      size: '8x8', // 849
      frame: 'light_up_frame', // +390
      sideWalls: '1_single', // +195
      halfWalls: 'set2_single', // +325
      rushProduction: true, // +145
      customColorCount: 3, // +30 (2 extra colors * 15)
      textLayerCount: 3, // +24 (2 extra layers * 12)
      imageLayerCount: 2, // +50 (2 * 25)
      quantity: 5, // 10% volume discount
    });

    const expectedUnit = 849 + 390 + 195 + 325 + 145 + 30 + 24 + 50; // 2008
    expect(quote.unitPrice).toBe(expectedUnit);
    expect(quote.subtotal).toBe(expectedUnit * 5);
    expect(quote.volumeDiscountPercent).toBe(10);
    expect(quote.totalPrice).toBe(expectedUnit * 5 * 0.9);
  });

  it('caches canonicalized identical requests without duplicating cache entries', async () => {
    const svc = new PricingService({ latencyMs: 0 });
    const q1 = await svc.getQuote({
      ...BASE_REQ,
      customizedPanels: ['front_valance', 'back_peak'],
      customColorCount: 2,
    });
    const q2 = await svc.getQuote({
      ...BASE_REQ,
      productId: 'CUSTOM-CANOPY-TENT',
      customizedPanels: ['back_peak', 'front_valance'],
      customColorCount: 2,
    });

    expect(q1.source).toBe('mock-pricing-api');
    expect(q2.source).toBe('cached');
    expect(svc.getCacheSize()).toBe(1);
  });

  it('rejects invalid requests at the validation boundary before calling API', async () => {
    const svc = new PricingService({ latencyMs: 0 });
    await expect(
      svc.getQuote({
        ...BASE_REQ,
        sideWalls: '3_single',
        halfWalls: 'set2_single',
      })
    ).rejects.toBeInstanceOf(PricingValidationError);

    await expect(
      svc.getQuote({
        ...BASE_REQ,
        quantity: 999,
      })
    ).rejects.toBeInstanceOf(PricingValidationError);
  });

  it('surfaces retryable service errors and recovers on retry', async () => {
    let fail = true;
    const svc = new PricingService({ latencyMs: 0, shouldFail: () => fail });

    await expect(svc.getQuote(BASE_REQ)).rejects.toBeInstanceOf(PricingServiceError);

    fail = false;
    const recovered = await svc.getQuote(BASE_REQ);
    expect(recovered.totalPrice).toBe(725);
  });
});
