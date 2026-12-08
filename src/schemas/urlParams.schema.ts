import { z } from 'zod';
import { VALIDATION_LIMITS } from '@/constants/validation';
import { parseSafeBoundedInteger } from '@/utils/safeNumber';
import { reconcileWallOptions } from '@/utils/canonicalize';
import type { ValidatedUrlParams } from '@/types/embed';
import type {
  FrameOptionId,
  HalfWallOptionId,
  SideWallOptionId,
  TentSizeId,
  ViewMode,
} from '@/types/product';

export const tentSizeSchema = z.enum(['5x5', '6.5x6.5', '8x8']);
export const frameOptionSchema = z.enum([
  'standard_frame',
  'canopy_only',
  'light_up_frame',
]);
export const sideWallOptionSchema = z.enum([
  'none',
  '1_single',
  '1_double',
  '3_single',
  '3_double',
]);
export const halfWallOptionSchema = z.enum([
  'none',
  'set2_single',
  'set2_double',
]);
export const viewModeSchema = z.enum(['2d', '3d']);

const SIZE_ALIASES: Record<string, TentSizeId> = {
  '5x5': '5x5',
  '5_5': '5x5',
  '6.5x6.5': '6.5x6.5',
  '6_5_6_5': '6.5x6.5',
  '8x8': '8x8',
  '8_8': '8x8',
};

function parseValidOrigin(raw: string | null): { origin: string | null; invalid: boolean } {
  if (!raw) return { origin: null, invalid: false };
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return { origin: parsed.origin, invalid: false };
    }
    return { origin: null, invalid: true };
  } catch {
    return { origin: null, invalid: true };
  }
}

/**
 * Strictly validates untrusted URL pathname & query parameters.
 * Never crashes on tampered/stale shared links — falls back safely and records user-visible warnings.
 */
export function parseUntrustedUrlParams(
  search: string,
  pathname = '/'
): ValidatedUrlParams {
  const params = new URLSearchParams(search);
  const warnings: string[] = [];

  const route: 'configurator' | 'shopify-demo' =
    pathname.replace(/\/+$/, '') === '/shopify-demo' ? 'shopify-demo' : 'configurator';

  // Size
  let size: TentSizeId = '6.5x6.5';
  const rawSize = params.get('size');
  if (rawSize !== null) {
    const alias = SIZE_ALIASES[rawSize.trim().toLowerCase()];
    const parsed = tentSizeSchema.safeParse(alias ?? rawSize.trim());
    if (parsed.success) {
      size = parsed.data;
    } else {
      warnings.push(
        `Unsupported tent size "${rawSize}" in URL — defaulted to 6.5' × 6.5'.`
      );
    }
  }

  // Frame
  let frame: FrameOptionId = 'standard_frame';
  const rawFrame = params.get('frame');
  if (rawFrame !== null) {
    const parsed = frameOptionSchema.safeParse(rawFrame.trim().toLowerCase());
    if (parsed.success) {
      frame = parsed.data;
    } else {
      warnings.push(`Unknown frame option "${rawFrame}" in URL — defaulted to Standard Frame.`);
    }
  }

  // Side walls
  let sideWalls: SideWallOptionId = 'none';
  const rawSide = params.get('sideWalls');
  if (rawSide !== null) {
    const parsed = sideWallOptionSchema.safeParse(rawSide.trim().toLowerCase());
    if (parsed.success) {
      sideWalls = parsed.data;
    } else {
      warnings.push(`Unknown side wall option "${rawSide}" in URL — reset to None.`);
    }
  }

  // Half walls
  let halfWalls: HalfWallOptionId = 'none';
  const rawHalf = params.get('halfWalls');
  if (rawHalf !== null) {
    const parsed = halfWallOptionSchema.safeParse(rawHalf.trim().toLowerCase());
    if (parsed.success) {
      halfWalls = parsed.data;
    } else {
      warnings.push(`Unknown half wall option "${rawHalf}" in URL — reset to None.`);
    }
  }

  // Mutual exclusion check
  const reconciled = reconcileWallOptions(sideWalls, halfWalls);
  if (reconciled.adjusted) {
    halfWalls = reconciled.halfWalls;
    warnings.push(
      'Half walls cannot be combined with 3 full side walls — half walls were cleared.'
    );
  }

  // Quantity (strict Number.isSafeInteger + bounds)
  let quantity = 1;
  const rawQty = params.get('qty');
  if (rawQty !== null) {
    const qtyResult = parseSafeBoundedInteger(
      rawQty,
      VALIDATION_LIMITS.minQuantity,
      VALIDATION_LIMITS.maxQuantity
    );
    if (qtyResult.ok) {
      quantity = qtyResult.value;
    } else {
      warnings.push(
        `Invalid quantity "${rawQty}" in URL (${qtyResult.reason}) — reset to 1.`
      );
    }
  }

  // Rush production
  const rawRush = params.get('rush');
  let rushProduction = false;
  if (rawRush !== null) {
    const lower = rawRush.trim().toLowerCase();
    if (lower === 'true' || lower === '1') {
      rushProduction = true;
    } else if (lower === 'false' || lower === '0') {
      rushProduction = false;
    } else {
      warnings.push(`Invalid rush parameter "${rawRush}" in URL — ignored.`);
    }
  }

  // View mode
  let mode: ViewMode = '2d';
  const rawMode = params.get('mode');
  if (rawMode !== null) {
    const parsed = viewModeSchema.safeParse(rawMode.trim().toLowerCase());
    if (parsed.success) {
      mode = parsed.data;
    } else {
      warnings.push(`Unknown view mode "${rawMode}" in URL — defaulted to 2D studio.`);
    }
  }

  // Embed flag
  const rawEmbed = params.get('embed');
  const embed = rawEmbed === 'true' || rawEmbed === '1';

  // Variant ID (optional alphanumeric/hyphen Shopify variant ID)
  const rawVariantId = params.get('variant_id');
  let variantId: string | null = null;
  if (rawVariantId !== null && rawVariantId.trim() !== '') {
    if (/^[a-zA-Z0-9_-]{1,64}$/.test(rawVariantId.trim())) {
      variantId = rawVariantId.trim();
    } else {
      warnings.push('Malformed variant_id parameter in URL — ignored.');
    }
  }

  // Parent origin (must be http/https)
  const originResult = parseValidOrigin(params.get('parent_origin'));
  if (originResult.invalid) {
    warnings.push('Invalid parent_origin URL parameter — iframe messaging disabled for security.');
  }

  const hasExplicitOptions = [
    'size',
    'frame',
    'sideWalls',
    'halfWalls',
    'qty',
    'rush',
    'mode',
  ].some((key) => params.has(key));

  return {
    size,
    frame,
    sideWalls,
    halfWalls,
    quantity,
    rushProduction,
    mode,
    embed,
    variantId,
    parentOrigin: originResult.origin,
    parentOriginInvalid: originResult.invalid,
    hasExplicitOptions,
    route,
    warnings,
  };
}
