import {
  BASE_VARIANT_PRICES_USD,
  CUSTOMIZATION_PRICING_RULES,
  FRAME_PRICE_DELTAS_USD,
  HALF_WALL_PRICE_DELTAS_USD,
  SIDE_WALL_PRICE_DELTAS_USD,
  VOLUME_DISCOUNT_TIERS,
} from '@/constants/pricing';
import { getProductById } from '@/products/registry';
import { pricingRequestSchema } from '@/schemas/pricing.schema';
import type {
  NormalizedPricingRequest,
  PricingLineItem,
  PricingQuote,
  PricingRequestInput,
} from '@/types/pricing';
import { canonicalizePricingRequest } from '@/utils/canonicalize';

export class PricingValidationError extends Error {
  readonly issues: readonly string[];

  constructor(issues: readonly string[]) {
    super(issues[0] ?? 'Invalid pricing request.');
    this.name = 'PricingValidationError';
    this.issues = issues;
  }
}

export class PricingServiceError extends Error {
  readonly retryable: boolean;

  constructor(message: string, retryable = true) {
    super(message);
    this.name = 'PricingServiceError';
    this.retryable = retryable;
  }
}

export interface PricingServiceOptions {
  /** Simulated network delay in ms (0 in tests) */
  readonly latencyMs?: number;
  /** Optional hook to simulate transient API failure for retry UX testing */
  readonly shouldFail?: () => boolean;
}

/**
 * Swappable Pricing / CRM API adapter.
 * Validates at the request boundary, canonicalizes inputs once, and keys cache by the canonical payload.
 * To connect a real backend/Shopify/CRM API later, replace `computeQuoteFromBackend` with `fetch()`.
 */
const MAX_QUOTE_CACHE_ENTRIES = 200;

export class PricingService {
  private readonly cache = new Map<string, PricingQuote>();
  private readonly latencyMs: number;
  private shouldFail: () => boolean;

  constructor(options: PricingServiceOptions = {}) {
    this.latencyMs = options.latencyMs ?? 160;
    this.shouldFail = options.shouldFail ?? (() => false);
  }

  setSimulatedFailure(fn: () => boolean): void {
    this.shouldFail = fn;
  }

  clearCache(): void {
    this.cache.clear();
  }

  getCacheSize(): number {
    return this.cache.size;
  }

  /**
   * Validates and canonicalizes a pricing request synchronously before making any API call.
   */
  validateAndCanonicalize(input: PricingRequestInput): NormalizedPricingRequest {
    const parsed = pricingRequestSchema.safeParse(input);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => i.message);
      throw new PricingValidationError(issues);
    }

    const product = getProductById(parsed.data.productId);
    if (!product) {
      throw new PricingValidationError([
        `Unknown product "${parsed.data.productId}".`,
      ]);
    }

    return canonicalizePricingRequest(parsed.data as PricingRequestInput);
  }

  async getQuote(
    input: PricingRequestInput,
    signal?: AbortSignal
  ): Promise<PricingQuote> {
    // 1. Validate at the request boundary before any cache lookup or API call
    const normalized = this.validateAndCanonicalize(input);

    // 2. Check normalized cache key
    const cached = this.cache.get(normalized.cacheKey);
    if (cached) {
      return { ...cached, source: 'cached' };
    }

    // 3. Simulate async pricing/CRM API call
    if (this.latencyMs > 0) {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(resolve, this.latencyMs);
        if (signal) {
          signal.addEventListener(
            'abort',
            () => {
              clearTimeout(timer);
              reject(new DOMException('Pricing request aborted', 'AbortError'));
            },
            { once: true }
          );
        }
      });
    }

    if (signal?.aborted) {
      throw new DOMException('Pricing request aborted', 'AbortError');
    }

    if (this.shouldFail()) {
      throw new PricingServiceError(
        'Pricing service is temporarily unreachable. Please retry to refresh your quote.',
        true
      );
    }

    const quote = this.computeQuote(normalized);
    if (this.cache.size >= MAX_QUOTE_CACHE_ENTRIES) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey !== undefined) {
        this.cache.delete(oldestKey);
      }
    }
    this.cache.set(normalized.cacheKey, quote);
    return quote;
  }

  private computeQuote(req: NormalizedPricingRequest): PricingQuote {
    const lineItems: PricingLineItem[] = [];
    const product = getProductById(req.productId);
    const variant = product?.variants[req.size];

    // 1. Base tent size
    const basePrice = BASE_VARIANT_PRICES_USD[req.size];
    lineItems.push({
      id: 'base_size',
      label: variant ? variant.name : `${req.size} Canopy Tent`,
      category: 'base',
      unitAmount: basePrice,
      totalAmount: basePrice * req.quantity,
      detail: '600D dye-sublimated canopy top + full-color roof print',
    });

    // 2. Frame kit adjustment
    const frameDelta = FRAME_PRICE_DELTAS_USD[req.frame];
    if (frameDelta !== 0) {
      const frameChoice = product?.frameOptions.find((f) => f.id === req.frame);
      lineItems.push({
        id: 'frame_kit',
        label: frameChoice?.shortLabel ?? req.frame,
        category: 'variant',
        unitAmount: frameDelta,
        totalAmount: frameDelta * req.quantity,
        detail: frameChoice?.description,
      });
    }

    // 3. Side walls add-on
    const sideWallDelta = SIDE_WALL_PRICE_DELTAS_USD[req.sideWalls];
    if (sideWallDelta > 0) {
      const choice = product?.sideWallOptions.find((s) => s.id === req.sideWalls);
      lineItems.push({
        id: 'side_walls',
        label: choice?.shortLabel ?? req.sideWalls,
        category: 'variant',
        unitAmount: sideWallDelta,
        totalAmount: sideWallDelta * req.quantity,
      });
    }

    // 4. Half walls add-on
    const halfWallDelta = HALF_WALL_PRICE_DELTAS_USD[req.halfWalls];
    if (halfWallDelta > 0) {
      const choice = product?.halfWallOptions.find((h) => h.id === req.halfWalls);
      lineItems.push({
        id: 'half_walls',
        label: choice?.shortLabel ?? req.halfWalls,
        category: 'variant',
        unitAmount: halfWallDelta,
        totalAmount: halfWallDelta * req.quantity,
      });
    }

    // 5. Dynamic customization surcharges
    const extraColors = Math.max(0, req.customColorCount - 1);
    if (extraColors > 0) {
      const unitAmt = extraColors * CUSTOMIZATION_PRICING_RULES.additionalPanelColorFeeUsd;
      lineItems.push({
        id: 'multi_color_panels',
        label: `Multi-Color Panel Split (${req.customColorCount} colors)`,
        category: 'customization',
        unitAmount: unitAmt,
        totalAmount: unitAmt * req.quantity,
        detail: `${extraColors} additional color zone${extraColors > 1 ? 's' : ''} × $${CUSTOMIZATION_PRICING_RULES.additionalPanelColorFeeUsd}`,
      });
    }

    const extraTextLayers = Math.max(
      0,
      req.textLayerCount - CUSTOMIZATION_PRICING_RULES.includedTextLayers
    );
    if (extraTextLayers > 0) {
      const unitAmt = extraTextLayers * CUSTOMIZATION_PRICING_RULES.extraTextLayerFeeUsd;
      lineItems.push({
        id: 'extra_text_layers',
        label: `Additional Typography Layers (+${extraTextLayers})`,
        category: 'customization',
        unitAmount: unitAmt,
        totalAmount: unitAmt * req.quantity,
        detail: `First text layer included; +$${CUSTOMIZATION_PRICING_RULES.extraTextLayerFeeUsd} per additional layer`,
      });
    }

    if (req.imageLayerCount > 0) {
      const unitAmt = req.imageLayerCount * CUSTOMIZATION_PRICING_RULES.perImageLayerFeeUsd;
      lineItems.push({
        id: 'custom_artwork_uploads',
        label: `Custom Logo / Artwork Placement (${req.imageLayerCount})`,
        category: 'customization',
        unitAmount: unitAmt,
        totalAmount: unitAmt * req.quantity,
        detail: `Vector/raster preflight & dye-sub color calibration ($${CUSTOMIZATION_PRICING_RULES.perImageLayerFeeUsd}/graphic)`,
      });
    }

    // 6. Rush production
    if (req.rushProduction) {
      const unitAmt = CUSTOMIZATION_PRICING_RULES.rushProductionFeeUsd;
      lineItems.push({
        id: 'rush_production',
        label: '24-Hour Rush Production',
        category: 'service',
        unitAmount: unitAmt,
        totalAmount: unitAmt * req.quantity,
        detail: 'Priority print queue + express proof sign-off',
      });
    }

    const unitPrice = lineItems.reduce((sum, item) => sum + item.unitAmount, 0);
    const subtotal = unitPrice * req.quantity;

    // 7. Volume discount tier
    const tier = VOLUME_DISCOUNT_TIERS.find((t) => req.quantity >= t.minQty);
    const volumeDiscountPercent = tier ? tier.percent : 0;
    const volumeDiscountAmount = Math.round(subtotal * (volumeDiscountPercent / 100) * 100) / 100;

    if (tier && volumeDiscountAmount > 0) {
      lineItems.push({
        id: 'volume_discount',
        label: tier.label,
        category: 'discount',
        unitAmount: -Math.round((volumeDiscountAmount / req.quantity) * 100) / 100,
        totalAmount: -volumeDiscountAmount,
      });
    }

    const totalPrice = Math.round((subtotal - volumeDiscountAmount) * 100) / 100;
    const hash = Math.abs(
      Array.from(req.cacheKey).reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 7)
    )
      .toString(36)
      .toUpperCase()
      .slice(0, 6);

    return {
      quoteId: `Q-${hash}`,
      cacheKey: req.cacheKey,
      currency: 'USD',
      unitPrice,
      quantity: req.quantity,
      subtotal,
      volumeDiscountPercent,
      volumeDiscountAmount,
      totalPrice,
      lineItems,
      estimatedProductionDays: req.rushProduction ? 1 : 2,
      estimatedDeliveryWindow: req.rushProduction ? '2–3 Business Days' : '5–7 Business Days',
      calculatedAt: new Date().toISOString(),
      source: 'mock-pricing-api',
    };
  }
}

export const pricingService = new PricingService();
