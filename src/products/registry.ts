import type { ProductDefinition, ProductVariantSpec, TentSizeId } from '@/types/product';
import { CANOPY_TENT_PRODUCT } from './canopyTent/definition';

const PRODUCT_CATALOG: Record<string, ProductDefinition> = {
  [CANOPY_TENT_PRODUCT.id]: CANOPY_TENT_PRODUCT,
};

export function listProducts(): readonly ProductDefinition[] {
  return Object.values(PRODUCT_CATALOG);
}

export function getProductById(productId: string): ProductDefinition | null {
  return PRODUCT_CATALOG[productId.trim().toLowerCase()] ?? null;
}

export function getDefaultProduct(): ProductDefinition {
  return CANOPY_TENT_PRODUCT;
}

export function getProductVariant(
  product: ProductDefinition,
  size: TentSizeId
): ProductVariantSpec {
  return product.variants[size];
}
