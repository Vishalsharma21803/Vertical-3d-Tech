import type { ConfigurationState, PantoneMatch } from './configuration';
import type { PricingQuote } from './pricing';
import type { PanelId } from './product';

export interface CapturedViews {
  readonly front: string;
  readonly back: string;
  readonly left: string;
  readonly right: string;
  readonly printFile: string;
  readonly uvLayout: string;
}

export interface PanelColorMetadataEntry {
  readonly hex: string;
  readonly pantone: string;
}

export interface ShopifyLineItemProperties {
  readonly 'Design ID': string;
  readonly 'Design Preview': string;
  readonly 'Configuration Summary': string;
  readonly '_Tent Size': string;
  readonly '_Frame Kit': string;
  readonly '_Side Walls': string;
  readonly '_Half Walls': string;
  readonly '_Rush Production': string;
  readonly '_Panel Colors': string;
  readonly '_Design Text': string;
  readonly '_Uploaded Assets': string;
  readonly '_Unit Price USD': string;
  readonly '_Customization Surcharge USD': string;
  readonly '_Pricing Quote ID': string;
  readonly '_Production PDF Ref': string;
  readonly '_Configuration JSON': string;
  readonly '_Design Notes'?: string;
}

export interface ShopifyAjaxCartPayload {
  readonly id: string;
  readonly sku: string;
  readonly quantity: number;
  readonly properties: ShopifyLineItemProperties;
}

export interface ShopifyDraftOrderLineItem {
  readonly title: string;
  readonly sku: string;
  readonly quantity: number;
  readonly originalUnitPrice: string;
  readonly customAttributes: readonly { readonly key: string; readonly value: string }[];
}

export interface ShopifyCartItemRecord {
  readonly cartItemId: string;
  readonly addedAt: string;
  readonly designId: string;
  readonly title: string;
  readonly variantSummary: string;
  readonly quantity: number;
  readonly unitPrice: number;
  readonly totalPrice: number;
  readonly ajaxPayload: ShopifyAjaxCartPayload;
  readonly draftOrderLineItem: ShopifyDraftOrderLineItem;
  readonly previews: CapturedViews;
  readonly panelPantoneMap: Record<PanelId, PantoneMatch>;
  readonly configuration: ConfigurationState;
  readonly quote: PricingQuote;
}
