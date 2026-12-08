import { ALL_PANEL_IDS } from '@/constants/panels';
import type { NormalizedPricingRequest, PricingRequestInput } from '@/types/pricing';
import type { HalfWallOptionId, PanelId, SideWallOptionId } from '@/types/product';

/**
 * Mutual exclusion rule from the reference product:
 * Selecting 3 full side walls makes half walls unavailable.
 */
export function areHalfWallsCompatible(sideWalls: SideWallOptionId): boolean {
  return sideWalls !== '3_single' && sideWalls !== '3_double';
}

export function reconcileWallOptions(
  sideWalls: SideWallOptionId,
  halfWalls: HalfWallOptionId
): {
  readonly sideWalls: SideWallOptionId;
  readonly halfWalls: HalfWallOptionId;
  readonly adjusted: boolean;
} {
  if (!areHalfWallsCompatible(sideWalls) && halfWalls !== 'none') {
    return { sideWalls, halfWalls: 'none', adjusted: true };
  }
  return { sideWalls, halfWalls, adjusted: false };
}

/**
 * Canonicalizes pricing inputs into a normalized object + deterministic cache key.
 * Semantically identical requests (e.g. different panel ordering, mixed case productId)
 * ALWAYS produce the exact same normalized payload and cache key.
 */
export function canonicalizePricingRequest(
  input: PricingRequestInput
): NormalizedPricingRequest {
  const panelOrder = new Map<PanelId, number>(
    ALL_PANEL_IDS.map((id, idx) => [id, idx])
  );

  const uniqueSortedPanels = Array.from(new Set(input.customizedPanels)).sort(
    (a, b) => (panelOrder.get(a) ?? 99) - (panelOrder.get(b) ?? 99)
  );

  const reconciled = reconcileWallOptions(input.sideWalls, input.halfWalls);
  const normalizedProductId = input.productId.trim().toLowerCase();

  const normalizedCore = {
    productId: normalizedProductId,
    size: input.size,
    frame: input.frame,
    sideWalls: reconciled.sideWalls,
    halfWalls: reconciled.halfWalls,
    rushProduction: Boolean(input.rushProduction),
    quantity: input.quantity,
    customizedPanels: uniqueSortedPanels,
    customColorCount: Math.max(1, input.customColorCount),
    textLayerCount: Math.max(0, input.textLayerCount),
    imageLayerCount: Math.max(0, input.imageLayerCount),
  };

  const cacheKey = JSON.stringify(normalizedCore);

  return {
    ...normalizedCore,
    cacheKey,
  };
}
