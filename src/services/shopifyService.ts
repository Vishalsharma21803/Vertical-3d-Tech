import { ALL_PANEL_IDS } from '@/constants/panels';
import { SHOPIFY_VARIANT_IDS } from '@/constants/pricing';
import { getProductById, getDefaultProduct } from '@/products/registry';
import type { ConfigurationState, PantoneMatch } from '@/types/configuration';
import type { PricingQuote } from '@/types/pricing';
import type { PanelId } from '@/types/product';
import type {
  CapturedViews,
  PanelColorMetadataEntry,
  ShopifyAjaxCartPayload,
  ShopifyCartItemRecord,
  ShopifyDraftOrderLineItem,
  ShopifyLineItemProperties,
} from '@/types/shopify';
import { findNearestPantone } from '@/utils/color';

export function buildPanelPantoneMap(
  panelColors: ConfigurationState['panelColors']
): Record<PanelId, PantoneMatch> {
  const result = {} as Record<PanelId, PantoneMatch>;
  for (const id of ALL_PANEL_IDS) {
    result[id] = findNearestPantone(panelColors[id]);
  }
  return result;
}

export function buildVariantSummary(config: ConfigurationState): string {
  const product = getProductById(config.productId) ?? getDefaultProduct();
  const variant = product.variants[config.size];
  const frame = product.frameOptions.find((f) => f.id === config.frame);
  const side = product.sideWallOptions.find((s) => s.id === config.sideWalls);
  const half = product.halfWallOptions.find((h) => h.id === config.halfWalls);

  const parts = [
    `${variant.shortLabel} ${frame?.shortLabel ?? config.frame}`,
    side && side.id !== 'none' ? side.shortLabel : null,
    half && half.id !== 'none' ? half.shortLabel : null,
    config.rushProduction ? '24h Rush' : null,
  ].filter(Boolean);

  return parts.join(' / ');
}

/**
 * Generates both a Shopify Storefront Ajax Cart payload (/cart/add.js)
 * and a Shopify Admin Draft Order line item payload (for custom dynamic unit pricing).
 */
export function buildShopifyCartRecord(
  config: ConfigurationState,
  quote: PricingQuote,
  previews: CapturedViews
): ShopifyCartItemRecord {
  const product = getProductById(config.productId) ?? getDefaultProduct();
  const variant = product.variants[config.size];
  const frameChoice = product.frameOptions.find((f) => f.id === config.frame);
  const sideChoice = product.sideWallOptions.find((s) => s.id === config.sideWalls);
  const halfChoice = product.halfWallOptions.find((h) => h.id === config.halfWalls);

  const shopifyVariantId = SHOPIFY_VARIANT_IDS[config.size][config.frame];
  const sku = `${variant.skuPrefix}-${config.frame.toUpperCase()}-${config.sideWalls.toUpperCase()}`;

  const panelPantoneMap = buildPanelPantoneMap(config.panelColors);
  const panelColorMetadata: Record<string, PanelColorMetadataEntry> = {};
  for (const id of ALL_PANEL_IDS) {
    panelColorMetadata[id] = {
      hex: config.panelColors[id],
      pantone: panelPantoneMap[id].name,
    };
  }

  const textLayersSummary = config.layers
    .filter((l) => l.type === 'text')
    .map((l) => ({
      text: l.text,
      font: l.fontFamily,
      size: l.fontSize,
      color: l.color,
      bold: l.bold,
      italic: l.italic,
      x: Number(l.x.toFixed(3)),
      y: Number(l.y.toFixed(3)),
      rotation: Math.round(l.rotation),
    }));

  const imageLayersSummary = config.layers
    .filter((l) => l.type === 'image')
    .map((l) => ({
      name: l.name,
      mimeType: l.mimeType,
      bytes: l.fileSizeBytes,
      x: Number(l.x.toFixed(3)),
      y: Number(l.y.toFixed(3)),
      width: Number(l.width.toFixed(3)),
      rotation: Math.round(l.rotation),
    }));

  const customizationTotal = quote.lineItems
    .filter((item) => item.category === 'customization')
    .reduce((sum, item) => sum + item.unitAmount, 0);

  // Strip base64 data URIs from compact Shopify line item JSON property (Shopify 255-char / size hygiene)
  const compactConfig = {
    schemaVersion: config.schemaVersion,
    designId: config.designId,
    productId: config.productId,
    size: config.size,
    frame: config.frame,
    sideWalls: config.sideWalls,
    halfWalls: config.halfWalls,
    rushProduction: config.rushProduction,
    quantity: config.quantity,
    panelColors: config.panelColors,
    layerCount: config.layers.length,
  };

  const variantSummary = buildVariantSummary(config);
  const pdfRef = `production-summary-${config.designId}.pdf`;

  const properties: ShopifyLineItemProperties = {
    'Design ID': config.designId,
    'Design Preview': `preview-front-${config.designId}.png`,
    'Configuration Summary': variantSummary,
    '_Tent Size': variant.shortLabel,
    '_Frame Kit': frameChoice?.label ?? config.frame,
    '_Side Walls': sideChoice?.label ?? config.sideWalls,
    '_Half Walls': halfChoice?.label ?? config.halfWalls,
    '_Rush Production': config.rushProduction ? 'Yes (24h)' : 'Standard (2 days)',
    '_Panel Colors': JSON.stringify(panelColorMetadata),
    '_Design Text': JSON.stringify(textLayersSummary),
    '_Uploaded Assets': JSON.stringify(imageLayersSummary),
    '_Unit Price USD': quote.unitPrice.toFixed(2),
    '_Customization Surcharge USD': customizationTotal.toFixed(2),
    '_Pricing Quote ID': quote.quoteId,
    '_Production PDF Ref': pdfRef,
    '_Configuration JSON': JSON.stringify(compactConfig),
    ...(config.designNotes.trim()
      ? { '_Design Notes': config.designNotes.trim() }
      : {}),
  };

  const ajaxPayload: ShopifyAjaxCartPayload = {
    id: shopifyVariantId,
    sku,
    quantity: config.quantity,
    properties,
  };

  const draftOrderLineItem: ShopifyDraftOrderLineItem = {
    title: `${variant.name} (${config.designId})`,
    sku,
    quantity: config.quantity,
    originalUnitPrice: quote.unitPrice.toFixed(2),
    customAttributes: Object.entries(properties).map(([key, value]) => ({
      key,
      value: String(value),
    })),
  };

  return {
    cartItemId: `cart_${config.designId}_${Date.now().toString(36)}`,
    addedAt: new Date().toISOString(),
    designId: config.designId,
    title: variant.name,
    variantSummary,
    quantity: config.quantity,
    unitPrice: quote.unitPrice,
    totalPrice: quote.totalPrice,
    ajaxPayload,
    draftOrderLineItem,
    previews,
    panelPantoneMap,
    configuration: config,
    quote,
  };
}
