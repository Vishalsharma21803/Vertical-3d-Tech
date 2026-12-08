import type {
  FrameOptionId,
  HalfWallOptionId,
  SideWallOptionId,
  TentSizeId,
} from '@/types/product';

/**
 * Pricing rules kept strictly in the service/constants layer — never hard-coded inside UI components.
 * Modeled on MVP Visuals USD pricing tiers adapted for 5x5, 6.5x6.5, and 8x8 canopy tents.
 */
export const BASE_VARIANT_PRICES_USD: Record<TentSizeId, number> = {
  '5x5': 595,
  '6.5x6.5': 725,
  '8x8': 849,
};

export const FRAME_PRICE_DELTAS_USD: Record<FrameOptionId, number> = {
  standard_frame: 0,
  canopy_only: -260,
  light_up_frame: 390,
};

export const SIDE_WALL_PRICE_DELTAS_USD: Record<SideWallOptionId, number> = {
  none: 0,
  '1_single': 195,
  '1_double': 315,
  '3_single': 565,
  '3_double': 895,
};

export const HALF_WALL_PRICE_DELTAS_USD: Record<HalfWallOptionId, number> = {
  none: 0,
  set2_single: 325,
  set2_double: 420,
};

export const CUSTOMIZATION_PRICING_RULES = {
  /** Base dye-sublimation print is included for 1 color; multi-panel color splits add custom dye setup */
  additionalPanelColorFeeUsd: 15,
  /** Included text layers before per-layer artwork setup applies */
  includedTextLayers: 1,
  extraTextLayerFeeUsd: 12,
  /** Per uploaded custom logo/graphic panel placement */
  perImageLayerFeeUsd: 25,
  /** Rush 24-hour production upgrade */
  rushProductionFeeUsd: 145,
} as const;

export const VOLUME_DISCOUNT_TIERS: readonly {
  readonly minQty: number;
  readonly percent: number;
  readonly label: string;
}[] = [
  { minQty: 10, percent: 15, label: '10+ Units (15% Bulk Discount)' },
  { minQty: 5, percent: 10, label: '5–9 Units (10% Bulk Discount)' },
  { minQty: 3, percent: 5, label: '3–4 Units (5% Bulk Discount)' },
] as const;

export const SHOPIFY_VARIANT_IDS: Record<
  TentSizeId,
  Record<FrameOptionId, string>
> = {
  '5x5': {
    standard_frame: '492010505001',
    canopy_only: '492010505002',
    light_up_frame: '492010505003',
  },
  '6.5x6.5': {
    standard_frame: '492010650001',
    canopy_only: '492010650002',
    light_up_frame: '492010650003',
  },
  '8x8': {
    standard_frame: '492010808001',
    canopy_only: '492010808002',
    light_up_frame: '492010808003',
  },
};
