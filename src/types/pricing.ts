import type {
  FrameOptionId,
  HalfWallOptionId,
  PanelId,
  SideWallOptionId,
  TentSizeId,
} from './product';

export interface PricingRequestInput {
  readonly productId: string;
  readonly size: TentSizeId;
  readonly frame: FrameOptionId;
  readonly sideWalls: SideWallOptionId;
  readonly halfWalls: HalfWallOptionId;
  readonly rushProduction: boolean;
  readonly quantity: number;
  readonly customizedPanels: readonly PanelId[];
  readonly customColorCount: number;
  readonly textLayerCount: number;
  readonly imageLayerCount: number;
}

export interface NormalizedPricingRequest {
  readonly productId: string;
  readonly size: TentSizeId;
  readonly frame: FrameOptionId;
  readonly sideWalls: SideWallOptionId;
  readonly halfWalls: HalfWallOptionId;
  readonly rushProduction: boolean;
  readonly quantity: number;
  readonly customizedPanels: readonly PanelId[];
  readonly customColorCount: number;
  readonly textLayerCount: number;
  readonly imageLayerCount: number;
  readonly cacheKey: string;
}

export interface PricingLineItem {
  readonly id: string;
  readonly label: string;
  readonly category: 'base' | 'variant' | 'customization' | 'service' | 'discount';
  readonly unitAmount: number;
  readonly totalAmount: number;
  readonly detail?: string;
}

export interface PricingQuote {
  readonly quoteId: string;
  readonly cacheKey: string;
  readonly currency: 'USD';
  readonly unitPrice: number;
  readonly quantity: number;
  readonly subtotal: number;
  readonly volumeDiscountPercent: number;
  readonly volumeDiscountAmount: number;
  readonly totalPrice: number;
  readonly lineItems: readonly PricingLineItem[];
  readonly estimatedProductionDays: number;
  readonly estimatedDeliveryWindow: string;
  readonly calculatedAt: string;
  readonly source: 'mock-pricing-api' | 'cached';
}

export type AsyncResourceStatus = 'idle' | 'loading' | 'success' | 'error';

export interface PricingQueryState {
  readonly status: AsyncResourceStatus;
  readonly quote: PricingQuote | null;
  readonly error: string | null;
  readonly isStale: boolean;
  readonly lastCacheKey: string | null;
}
