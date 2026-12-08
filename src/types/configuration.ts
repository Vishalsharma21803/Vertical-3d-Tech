import type {
  FrameOptionId,
  HalfWallOptionId,
  PanelId,
  SideWallOptionId,
  TentSizeId,
} from './product';

export type PanelColorMap = Record<PanelId, string>;

export interface BaseCanvasLayer {
  readonly id: string;
  readonly type: 'text' | 'image';
  /** Normalized UV center X in [0..1] */
  readonly x: number;
  /** Normalized UV center Y in [0..1] */
  readonly y: number;
  /** Normalized width relative to atlas size (1024px base) */
  readonly width: number;
  /** Normalized height relative to atlas size (1024px base) */
  readonly height: number;
  /** Rotation in degrees */
  readonly rotation: number;
  /** Opacity in [0.1..1] */
  readonly opacity: number;
  /** Optional semantic panel this layer was placed on */
  readonly targetPanel?: Exclude<PanelId, 'center_cap'>;
  readonly visible: boolean;
}

export interface TextCanvasLayer extends BaseCanvasLayer {
  readonly type: 'text';
  readonly text: string;
  readonly fontFamily: string;
  /** Font size in reference 1024px canvas pixels (10..100) */
  readonly fontSize: number;
  readonly color: string;
  readonly bold: boolean;
  readonly italic: boolean;
}

export interface ImageCanvasLayer extends BaseCanvasLayer {
  readonly type: 'image';
  readonly name: string;
  /** Data URL (or object/asset URL) */
  readonly src: string;
  readonly naturalWidth: number;
  readonly naturalHeight: number;
  readonly mimeType: string;
  readonly fileSizeBytes: number;
}

export type CanvasLayer = TextCanvasLayer | ImageCanvasLayer;

export interface ProductSelectionState {
  readonly productId: string;
  readonly size: TentSizeId;
  readonly frame: FrameOptionId;
  readonly sideWalls: SideWallOptionId;
  readonly halfWalls: HalfWallOptionId;
  readonly rushProduction: boolean;
  readonly quantity: number;
  readonly designNotes: string;
}

export interface DesignSnapshot {
  readonly panelColors: PanelColorMap;
  readonly layers: readonly CanvasLayer[];
}

export interface ConfigurationState extends ProductSelectionState, DesignSnapshot {
  readonly schemaVersion: 1;
  readonly designId: string;
  readonly updatedAt: string;
}

export interface PantoneMatch {
  readonly code: string;
  readonly name: string;
  readonly hex: string;
  readonly distance: number;
}
