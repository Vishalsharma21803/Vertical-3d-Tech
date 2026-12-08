import { create } from 'zustand';
import { DEFAULT_FONT_ID } from '@/constants/fonts';
import {
  ALL_PANEL_IDS,
  createDefaultPanelColors,
  DEFAULT_CANOPY_COLOR,
  resolvePanelsForTarget,
} from '@/constants/panels';
import { VALIDATION_LIMITS } from '@/constants/validation';
import { getDefaultProduct, getProductById } from '@/products/registry';
import type {
  CanvasLayer,
  ConfigurationState,
  DesignSnapshot,
  ImageCanvasLayer,
  PanelColorMap,
  TextCanvasLayer,
} from '@/types/configuration';
import type { PricingRequestInput } from '@/types/pricing';
import type {
  CameraPresetId,
  FrameOptionId,
  HalfWallOptionId,
  PanelColorTarget,
  PanelId,
  SideWallOptionId,
  TentSizeId,
  ToolTabId,
  ViewMode,
} from '@/types/product';
import { reconcileWallOptions } from '@/utils/canonicalize';
import { normalizeHexColor } from '@/utils/color';
import { generateDesignId, generateLayerId } from '@/utils/designId';
import { clampNumber } from '@/utils/safeNumber';

interface ConfiguratorStoreState {
  // Structured configuration fields
  readonly designId: string;
  readonly productId: string;
  readonly size: TentSizeId;
  readonly frame: FrameOptionId;
  readonly sideWalls: SideWallOptionId;
  readonly halfWalls: HalfWallOptionId;
  readonly rushProduction: boolean;
  readonly quantity: number;
  readonly designNotes: string;
  readonly panelColors: PanelColorMap;
  readonly layers: readonly CanvasLayer[];

  // UI & editor state (excluded from serialized ConfigurationState)
  readonly viewMode: ViewMode;
  readonly activeTab: ToolTabId;
  readonly drawerOpen: boolean;
  readonly selectedColorTarget: PanelColorTarget;
  readonly selectedLayerId: string | null;
  readonly activePlacementPanel: Exclude<PanelId, 'center_cap'>;
  readonly cameraPreset: CameraPresetId;
  readonly uvDebugMode: boolean;
  readonly showPanelLabels: boolean;
  readonly canvasZoom: number;
  readonly statusBanner: string | null;

  // Undo/Redo history for design edits
  readonly past: readonly DesignSnapshot[];
  readonly future: readonly DesignSnapshot[];

  // Actions — Product & Options
  setSize: (size: TentSizeId) => void;
  setFrame: (frame: FrameOptionId) => void;
  setSideWalls: (sideWalls: SideWallOptionId) => void;
  setHalfWalls: (halfWalls: HalfWallOptionId) => void;
  setRushProduction: (rush: boolean) => void;
  setQuantity: (qty: number) => void;
  setDesignNotes: (notes: string) => void;
  hydrateFromUrlOptions: (opts: {
    size: TentSizeId;
    frame: FrameOptionId;
    sideWalls: SideWallOptionId;
    halfWalls: HalfWallOptionId;
    quantity: number;
    rushProduction: boolean;
    mode: ViewMode;
    hasExplicitOptions: boolean;
    warnings: readonly string[];
  }) => void;

  // Actions — Colors
  setSelectedColorTarget: (target: PanelColorTarget) => void;
  applyColorToTarget: (hex: string, targetOverride?: PanelColorTarget) => void;

  // Actions — Layers
  addTextLayer: (panel?: Exclude<PanelId, 'center_cap'>) => string | null;
  addImageLayer: (
    payload: {
      name: string;
      src: string;
      naturalWidth: number;
      naturalHeight: number;
      mimeType: string;
      fileSizeBytes: number;
    },
    panel?: Exclude<PanelId, 'center_cap'>
  ) => string | null;
  updateLayer: (
    layerId: string,
    patch: Partial<TextCanvasLayer> | Partial<ImageCanvasLayer>,
    recordHistory?: boolean
  ) => void;
  commitLayerTransform: (snapshotBeforeDrag: DesignSnapshot) => void;
  deleteLayer: (layerId: string) => void;
  bringLayerToFront: (layerId: string) => void;
  selectLayer: (layerId: string | null) => void;
  setActivePlacementPanel: (panel: Exclude<PanelId, 'center_cap'>) => void;

  // Actions — History & Reset
  undo: () => void;
  redo: () => void;
  resetDesign: () => void;
  loadConfiguration: (config: ConfigurationState) => void;

  // Actions — UI
  setViewMode: (mode: ViewMode) => void;
  setActiveTab: (tab: ToolTabId) => void;
  setDrawerOpen: (open: boolean) => void;
  setCameraPreset: (preset: CameraPresetId) => void;
  toggleUvDebug: () => void;
  togglePanelLabels: () => void;
  setCanvasZoom: (zoom: number) => void;
  dismissStatusBanner: () => void;
  setStatusBanner: (msg: string | null) => void;
}

function captureSnapshot(state: {
  panelColors: PanelColorMap;
  layers: readonly CanvasLayer[];
}): DesignSnapshot {
  return {
    panelColors: { ...state.panelColors },
    layers: state.layers.map((layer) => ({ ...layer })),
  };
}

function pushPast(
  past: readonly DesignSnapshot[],
  snapshot: DesignSnapshot
): readonly DesignSnapshot[] {
  const next = [...past, snapshot];
  if (next.length > VALIDATION_LIMITS.maxHistoryEntries) {
    return next.slice(next.length - VALIDATION_LIMITS.maxHistoryEntries);
  }
  return next;
}

const defaultProduct = getDefaultProduct();

export const useConfiguratorStore = create<ConfiguratorStoreState>((set, get) => ({
  designId: generateDesignId('T'),
  productId: defaultProduct.id,
  size: defaultProduct.defaultSize,
  frame: defaultProduct.defaultFrame,
  sideWalls: defaultProduct.defaultSideWalls,
  halfWalls: defaultProduct.defaultHalfWalls,
  rushProduction: false,
  quantity: 1,
  designNotes: '',
  panelColors: createDefaultPanelColors(DEFAULT_CANOPY_COLOR),
  layers: [],

  viewMode: '2d',
  activeTab: 'background',
  drawerOpen: typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
  selectedColorTarget: 'all_parts',
  selectedLayerId: null,
  activePlacementPanel: 'front_peak',
  cameraPreset: 'orbit',
  uvDebugMode: false,
  showPanelLabels: true,
  canvasZoom: 1,
  statusBanner: null,

  past: [],
  future: [],

  setSize: (size) => set({ size }),

  setFrame: (frame) => set({ frame }),

  setSideWalls: (sideWalls) =>
    set((state) => {
      const reconciled = reconcileWallOptions(sideWalls, state.halfWalls);
      return {
        sideWalls: reconciled.sideWalls,
        halfWalls: reconciled.halfWalls,
        statusBanner: reconciled.adjusted
          ? 'Half walls were cleared because 3 full side walls already enclose those sides.'
          : state.statusBanner,
      };
    }),

  setHalfWalls: (halfWalls) =>
    set((state) => {
      const reconciled = reconcileWallOptions(state.sideWalls, halfWalls);
      if (reconciled.adjusted) {
        return {
          statusBanner:
            'Half walls cannot be combined with 3 full side walls. Switch Side Walls to None or 1 Back Wall first.',
        };
      }
      return { halfWalls: reconciled.halfWalls };
    }),

  setRushProduction: (rushProduction) => set({ rushProduction }),

  setQuantity: (qty) => {
    if (!Number.isSafeInteger(qty)) return;
    set({
      quantity: clampNumber(
        qty,
        VALIDATION_LIMITS.minQuantity,
        VALIDATION_LIMITS.maxQuantity
      ),
    });
  },

  setDesignNotes: (designNotes) =>
    set({ designNotes: designNotes.slice(0, VALIDATION_LIMITS.maxDesignNotesLength) }),

  hydrateFromUrlOptions: (opts) =>
    set((state) => ({
      ...(opts.hasExplicitOptions
        ? {
            size: opts.size,
            frame: opts.frame,
            sideWalls: opts.sideWalls,
            halfWalls: opts.halfWalls,
            quantity: opts.quantity,
            rushProduction: opts.rushProduction,
            viewMode: opts.mode,
          }
        : {}),
      statusBanner:
        opts.warnings.length > 0 ? opts.warnings[0]! : state.statusBanner,
    })),

  setSelectedColorTarget: (selectedColorTarget) =>
    set((state) => ({
      selectedColorTarget,
      activePlacementPanel:
        selectedColorTarget !== 'all_parts' &&
        selectedColorTarget !== 'all_valances' &&
        selectedColorTarget !== 'all_peaks'
          ? selectedColorTarget
          : state.activePlacementPanel,
    })),

  applyColorToTarget: (rawHex, targetOverride) => {
    const normalized = normalizeHexColor(rawHex);
    if (!normalized) return;
    set((state) => {
      const target = targetOverride ?? state.selectedColorTarget;
      const panels = resolvePanelsForTarget(target);
      const changed = panels.some((id) => state.panelColors[id] !== normalized);
      if (!changed) return state;

      const snapshot = captureSnapshot(state);
      const nextColors: PanelColorMap = { ...state.panelColors };
      for (const id of panels) {
        nextColors[id] = normalized;
      }

      return {
        panelColors: nextColors,
        past: pushPast(state.past, snapshot),
        future: [],
      };
    });
  },

  addTextLayer: (panelOverride) => {
    const state = get();
    if (state.layers.length >= VALIDATION_LIMITS.maxLayers) {
      set({
        statusBanner: `Maximum of ${VALIDATION_LIMITS.maxLayers} design layers reached. Delete a layer before adding another.`,
      });
      return null;
    }

    const panelId = panelOverride ?? state.activePlacementPanel;
    const product = getProductById(state.productId) ?? defaultProduct;
    const variant = product.variants[state.size];
    const panelSpec = variant.panels[panelId];
    const id = generateLayerId('txt');
    const isValance = panelSpec.kind === 'valance';

    const newLayer: TextCanvasLayer = {
      id,
      type: 'text',
      text: 'YOUR BRAND',
      fontFamily: DEFAULT_FONT_ID,
      fontSize: isValance ? 32 : 40,
      color: '#18181b',
      bold: true,
      italic: false,
      x: panelSpec.placementAnchor.u,
      y: panelSpec.placementAnchor.v,
      width: isValance ? 0.28 : 0.24,
      height: isValance ? 0.06 : 0.08,
      rotation: panelSpec.uprightRotationDeg,
      opacity: 1,
      targetPanel: panelId,
      visible: true,
    };

    const snapshot = captureSnapshot(state);
    set({
      layers: [...state.layers, newLayer],
      selectedLayerId: id,
      activeTab: 'text',
      drawerOpen: typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
      past: pushPast(state.past, snapshot),
      future: [],
    });
    return id;
  },

  addImageLayer: (payload, panelOverride) => {
    const state = get();
    if (state.layers.length >= VALIDATION_LIMITS.maxLayers) {
      set({
        statusBanner: `Maximum of ${VALIDATION_LIMITS.maxLayers} design layers reached.`,
      });
      return null;
    }

    const panelId = panelOverride ?? state.activePlacementPanel;
    const product = getProductById(state.productId) ?? defaultProduct;
    const variant = product.variants[state.size];
    const panelSpec = variant.panels[panelId];
    const id = generateLayerId('img');
    const aspect = payload.naturalWidth / Math.max(1, payload.naturalHeight);
    const maxW = panelSpec.kind === 'valance' ? 0.16 : 0.2;
    const maxH = panelSpec.kind === 'valance' ? 0.085 : 0.16;

    let width = maxW;
    let height = width / aspect;
    if (height > maxH) {
      height = maxH;
      width = height * aspect;
    }

    const newLayer: ImageCanvasLayer = {
      id,
      type: 'image',
      name: payload.name,
      src: payload.src,
      naturalWidth: payload.naturalWidth,
      naturalHeight: payload.naturalHeight,
      mimeType: payload.mimeType,
      fileSizeBytes: payload.fileSizeBytes,
      x: panelSpec.placementAnchor.u,
      y: panelSpec.placementAnchor.v,
      width: clampNumber(width, VALIDATION_LIMITS.minLayerScale, VALIDATION_LIMITS.maxLayerScale),
      height: clampNumber(height, VALIDATION_LIMITS.minLayerScale, VALIDATION_LIMITS.maxLayerScale),
      rotation: panelSpec.uprightRotationDeg,
      opacity: 1,
      targetPanel: panelId,
      visible: true,
    };

    const snapshot = captureSnapshot(state);
    set({
      layers: [...state.layers, newLayer],
      selectedLayerId: id,
      activeTab: 'uploads',
      drawerOpen: typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
      past: pushPast(state.past, snapshot),
      future: [],
    });
    return id;
  },

  updateLayer: (layerId, patch, recordHistory = true) =>
    set((state) => {
      const idx = state.layers.findIndex((l) => l.id === layerId);
      if (idx === -1) return state;

      const snapshot = recordHistory ? captureSnapshot(state) : null;
      const updated = state.layers.map((layer) => {
        if (layer.id !== layerId) return layer;
        const merged = { ...layer, ...patch } as CanvasLayer;
        if (
          merged.type === 'text' &&
          ('text' in patch || 'fontSize' in patch) &&
          !('width' in patch) &&
          !('height' in patch)
        ) {
          const lines = merged.text.split('\n');
          const maxChars = Math.max(1, ...lines.map((ln) => ln.length));
          const estWidth = clampNumber(
            (maxChars * merged.fontSize * 0.62) / 1024 + 0.03,
            0.08,
            0.85
          );
          const estHeight = clampNumber(
            (lines.length * merged.fontSize * 1.28) / 1024 + 0.02,
            0.045,
            0.5
          );
          return { ...merged, width: estWidth, height: estHeight };
        }
        return merged;
      });

      return {
        layers: updated,
        ...(snapshot
          ? { past: pushPast(state.past, snapshot), future: [] }
          : {}),
      };
    }),

  commitLayerTransform: (snapshotBeforeDrag) =>
    set((state) => ({
      past: pushPast(state.past, snapshotBeforeDrag),
      future: [],
    })),

  deleteLayer: (layerId) =>
    set((state) => {
      if (!state.layers.some((l) => l.id === layerId)) return state;
      const snapshot = captureSnapshot(state);
      return {
        layers: state.layers.filter((l) => l.id !== layerId),
        selectedLayerId:
          state.selectedLayerId === layerId ? null : state.selectedLayerId,
        past: pushPast(state.past, snapshot),
        future: [],
      };
    }),

  bringLayerToFront: (layerId) =>
    set((state) => {
      const target = state.layers.find((l) => l.id === layerId);
      if (!target) return state;
      const others = state.layers.filter((l) => l.id !== layerId);
      if (state.layers[state.layers.length - 1]?.id === layerId) return state;
      const snapshot = captureSnapshot(state);
      return {
        layers: [...others, target],
        past: pushPast(state.past, snapshot),
        future: [],
      };
    }),

  selectLayer: (selectedLayerId) =>
    set((state) => {
      if (!selectedLayerId) return { selectedLayerId: null };
      const layer = state.layers.find((l) => l.id === selectedLayerId);
      if (!layer) return { selectedLayerId: null };
      return {
        selectedLayerId,
        activeTab: layer.type === 'text' ? 'text' : 'uploads',
        drawerOpen: typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
      };
    }),

  setActivePlacementPanel: (activePlacementPanel) =>
    set({ activePlacementPanel }),

  undo: () =>
    set((state) => {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1]!;
      const current = captureSnapshot(state);
      const stillHasSelected = previous.layers.some(
        (l) => l.id === state.selectedLayerId
      );
      return {
        panelColors: previous.panelColors,
        layers: previous.layers,
        selectedLayerId: stillHasSelected ? state.selectedLayerId : null,
        past: state.past.slice(0, -1),
        future: [current, ...state.future].slice(
          0,
          VALIDATION_LIMITS.maxHistoryEntries
        ),
      };
    }),

  redo: () =>
    set((state) => {
      if (state.future.length === 0) return state;
      const next = state.future[0]!;
      const current = captureSnapshot(state);
      const stillHasSelected = next.layers.some(
        (l) => l.id === state.selectedLayerId
      );
      return {
        panelColors: next.panelColors,
        layers: next.layers,
        selectedLayerId: stillHasSelected ? state.selectedLayerId : null,
        past: pushPast(state.past, current),
        future: state.future.slice(1),
      };
    }),

  resetDesign: () =>
    set((state) => {
      const snapshot = captureSnapshot(state);
      return {
        panelColors: createDefaultPanelColors(DEFAULT_CANOPY_COLOR),
        layers: [],
        selectedLayerId: null,
        selectedColorTarget: 'all_parts',
        past: pushPast(state.past, snapshot),
        future: [],
        statusBanner: 'Canvas design reset to default MVP Gold canopy.',
      };
    }),

  loadConfiguration: (config) =>
    set((state) => {
      const reconciled = reconcileWallOptions(config.sideWalls, config.halfWalls);
      const snapshot = captureSnapshot(state);
      return {
        designId: config.designId,
        productId: config.productId,
        size: config.size,
        frame: config.frame,
        sideWalls: reconciled.sideWalls,
        halfWalls: reconciled.halfWalls,
        rushProduction: config.rushProduction,
        quantity: config.quantity,
        designNotes: config.designNotes,
        panelColors: { ...config.panelColors },
        layers: config.layers.map((l) => ({ ...l })),
        selectedLayerId: null,
        past: pushPast(state.past, snapshot),
        future: [],
        statusBanner: `Loaded configuration ${config.designId}.`,
      };
    }),

  setViewMode: (viewMode) => set({ viewMode }),
  setActiveTab: (activeTab) => set({ activeTab, drawerOpen: true }),
  setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
  setCameraPreset: (cameraPreset) => set({ cameraPreset }),
  toggleUvDebug: () => set((state) => ({ uvDebugMode: !state.uvDebugMode })),
  togglePanelLabels: () =>
    set((state) => ({ showPanelLabels: !state.showPanelLabels })),
  setCanvasZoom: (zoom) => set({ canvasZoom: clampNumber(zoom, 0.5, 2) }),
  dismissStatusBanner: () => set({ statusBanner: null }),
  setStatusBanner: (statusBanner) => set({ statusBanner }),
}));

/**
 * Extracts a clean, serializable ConfigurationState snapshot from store state.
 */
export function selectSerializableConfiguration(
  state: ConfiguratorStoreState
): ConfigurationState {
  return {
    schemaVersion: 1,
    designId: state.designId,
    updatedAt: new Date().toISOString(),
    productId: state.productId,
    size: state.size,
    frame: state.frame,
    sideWalls: state.sideWalls,
    halfWalls: state.halfWalls,
    rushProduction: state.rushProduction,
    quantity: state.quantity,
    designNotes: state.designNotes,
    panelColors: { ...state.panelColors },
    layers: state.layers.map((l) => ({ ...l })),
  };
}

export type PricingSliceState = Pick<
  ConfiguratorStoreState,
  | 'productId'
  | 'size'
  | 'frame'
  | 'sideWalls'
  | 'halfWalls'
  | 'rushProduction'
  | 'quantity'
  | 'panelColors'
  | 'layers'
>;

/**
 * Derives the PricingRequestInput cleanly from current store state.
 */
export function selectPricingRequestInput(
  state: PricingSliceState
): PricingRequestInput {
  const uniqueColors = new Set(
    ALL_PANEL_IDS.map((id) => state.panelColors[id].toLowerCase())
  );
  const customizedPanels = ALL_PANEL_IDS.filter(
    (id) => state.panelColors[id].toLowerCase() !== DEFAULT_CANOPY_COLOR
  );
  const textLayerCount = state.layers.filter((l) => l.type === 'text').length;
  const imageLayerCount = state.layers.filter((l) => l.type === 'image').length;

  return {
    productId: state.productId,
    size: state.size,
    frame: state.frame,
    sideWalls: state.sideWalls,
    halfWalls: state.halfWalls,
    rushProduction: state.rushProduction,
    quantity: state.quantity,
    customizedPanels,
    customColorCount: Math.max(1, uniqueColors.size),
    textLayerCount,
    imageLayerCount,
  };
}
