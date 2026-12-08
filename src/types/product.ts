export type TentSizeId = '5x5' | '6.5x6.5' | '8x8';

export type FrameOptionId = 'standard_frame' | 'canopy_only' | 'light_up_frame';

export type SideWallOptionId =
  | 'none'
  | '1_single'
  | '1_double'
  | '3_single'
  | '3_double';

export type HalfWallOptionId = 'none' | 'set2_single' | 'set2_double';

export type PanelId =
  | 'front_peak'
  | 'back_peak'
  | 'left_peak'
  | 'right_peak'
  | 'front_valance'
  | 'back_valance'
  | 'left_valance'
  | 'right_valance'
  | 'center_cap';

export type PanelColorTarget =
  | 'all_parts'
  | 'all_valances'
  | 'all_peaks'
  | Exclude<PanelId, 'center_cap'>;

export type CameraPresetId = 'orbit' | 'front' | 'back' | 'left' | 'right' | 'top';

export type ViewMode = '2d' | '3d';

export type ToolTabId = 'configure' | 'uploads' | 'text' | 'background';

export interface UVPoint {
  readonly u: number;
  readonly v: number;
}

export interface UVRect {
  readonly uMin: number;
  readonly uMax: number;
  readonly vMin: number;
  readonly vMax: number;
}

export interface PanelUVSpec {
  readonly id: PanelId;
  readonly label: string;
  readonly shortLabel: string;
  readonly kind: 'peak' | 'valance' | 'cap';
  /** Rotation in degrees for upright content on this panel (0 = +Z front, 180 = -Z back, 90 = -X left, -90 = +X right) */
  readonly uprightRotationDeg: number;
  /** Exact visible polygon in normalized [0..1] UV coordinates (for dashed seam guide + hit test) */
  readonly outlinePolygon: readonly UVPoint[];
  /** Expanded bleed polygon filled during background painting so 3D seams have zero gaps */
  readonly bleedPolygon: readonly UVPoint[];
  /** Anchor point (u, v) where newly placed text/images land when targeting this panel */
  readonly placementAnchor: UVPoint;
  /** Bounds for quick containment & label placement */
  readonly bounds: UVRect;
}

export interface ModelFootprint {
  readonly halfWidth: number;
  readonly valanceBottomY: number;
  readonly valanceTopY: number;
  readonly peakTopY: number;
  readonly legBottomY: number;
}

export interface ProductVariantSpec {
  readonly id: TentSizeId;
  readonly skuPrefix: string;
  readonly name: string;
  readonly shortLabel: string;
  readonly dimensionsLabel: string;
  readonly modelUrl: string;
  readonly fallbackModelUrl?: string;
  readonly fabricMaterialName: string;
  readonly innerFabricMaterialName: string;
  readonly metalMaterialName: string;
  readonly footprint: ModelFootprint;
  readonly cameraDistance: number;
  readonly panels: Record<PanelId, PanelUVSpec>;
  /** Exact 2D printable canvas visual guide bounds */
  readonly seamGuideStyle: 'pinwheel' | 'planar';
}

export interface OptionChoice<TId extends string> {
  readonly id: TId;
  readonly label: string;
  readonly shortLabel: string;
  readonly description: string;
  readonly badge?: string;
}

export interface ProductDefinition {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly tagline: string;
  readonly materialSpec: string;
  readonly defaultSize: TentSizeId;
  readonly defaultFrame: FrameOptionId;
  readonly defaultSideWalls: SideWallOptionId;
  readonly defaultHalfWalls: HalfWallOptionId;
  readonly defaultBaseColor: string;
  readonly variants: Record<TentSizeId, ProductVariantSpec>;
  readonly frameOptions: readonly OptionChoice<FrameOptionId>[];
  readonly sideWallOptions: readonly OptionChoice<SideWallOptionId>[];
  readonly halfWallOptions: readonly OptionChoice<HalfWallOptionId>[];
}
