import type { ConfigurationState } from './configuration';
import type { PricingQuote } from './pricing';
import type {
  FrameOptionId,
  HalfWallOptionId,
  SideWallOptionId,
  TentSizeId,
  ViewMode,
} from './product';
import type { CapturedViews, ShopifyAjaxCartPayload } from './shopify';

export interface ValidatedUrlParams {
  readonly size: TentSizeId;
  readonly frame: FrameOptionId;
  readonly sideWalls: SideWallOptionId;
  readonly halfWalls: HalfWallOptionId;
  readonly quantity: number;
  readonly rushProduction: boolean;
  readonly mode: ViewMode;
  readonly embed: boolean;
  readonly variantId: string | null;
  readonly parentOrigin: string | null;
  readonly parentOriginInvalid: boolean;
  readonly hasExplicitOptions: boolean;
  readonly route: 'configurator' | 'shopify-demo';
  readonly warnings: readonly string[];
}

export type IframeOutboundMessage =
  | {
      readonly type: 'TENT_CONFIGURATOR_READY';
      readonly designId: string;
      readonly size: TentSizeId;
    }
  | {
      readonly type: 'TENT_PRICE_UPDATED';
      readonly designId: string;
      readonly totalPrice: number;
      readonly unitPrice: number;
      readonly currency: 'USD';
      readonly quoteId: string;
    }
  | {
      readonly type: 'TENT_SAVE_AND_EXIT';
      readonly designId: string;
      readonly size: TentSizeId;
      readonly summary: string;
      readonly customizedSidesCount: number;
      readonly textCount: number;
      readonly imageCount: number;
      readonly configuration: ConfigurationState;
      readonly quote: PricingQuote;
      readonly shopifyPayload: ShopifyAjaxCartPayload;
      readonly previews: CapturedViews;
    }
  | {
      readonly type: 'TENT_CONFIGURATOR_CLOSE';
      readonly designId: string;
    };

export type IframeInboundMessage =
  | {
      readonly type: 'TENT_SET_OPTIONS';
      readonly payload: {
        readonly size?: TentSizeId;
        readonly frame?: FrameOptionId;
        readonly sideWalls?: SideWallOptionId;
        readonly halfWalls?: HalfWallOptionId;
        readonly quantity?: number;
        readonly rushProduction?: boolean;
      };
    }
  | {
      readonly type: 'TENT_LOAD_CONFIGURATION';
      readonly payload: unknown;
    };
