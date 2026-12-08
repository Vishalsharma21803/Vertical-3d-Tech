import { getFontCssFamily } from '@/constants/fonts';
import { CUSTOMIZABLE_PANEL_IDS, PANEL_DISPLAY_LABELS } from '@/constants/panels';
import type { CanvasLayer, PanelColorMap } from '@/types/configuration';
import type { PanelId, ProductVariantSpec, UVPoint } from '@/types/product';
import { isLightColor } from '@/utils/color';

const MAX_IMAGE_CACHE_SIZE = 40;
const loadedImageCache = new Map<string, HTMLImageElement>();
const failedImageSet = new Set<string>();
const loadingImagePromises = new Map<string, Promise<HTMLImageElement | null>>();

export function getCachedImage(src: string): HTMLImageElement | null {
  const existing = loadedImageCache.get(src);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return existing;
  }
  return null;
}

export function preloadImage(src: string): Promise<HTMLImageElement | null> {
  const existing = getCachedImage(src);
  if (existing) return Promise.resolve(existing);

  const pending = loadingImagePromises.get(src);
  if (pending) return pending;

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      failedImageSet.delete(src);
      if (loadedImageCache.size >= MAX_IMAGE_CACHE_SIZE) {
        const oldestKey = loadedImageCache.keys().next().value;
        if (oldestKey !== undefined) {
          loadedImageCache.delete(oldestKey);
        }
      }
      loadedImageCache.set(src, img);
      loadingImagePromises.delete(src);
      resolve(img);
    };
    img.onerror = () => {
      failedImageSet.add(src);
      loadingImagePromises.delete(src);
      resolve(null);
    };
    img.src = src;
  });

  loadingImagePromises.set(src, promise);
  return promise;
}

function tracePolygon(
  ctx: CanvasRenderingContext2D,
  polygon: readonly UVPoint[],
  size: number
): void {
  if (polygon.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(polygon[0]!.u * size, polygon[0]!.v * size);
  for (let i = 1; i < polygon.length; i++) {
    ctx.lineTo(polygon[i]!.u * size, polygon[i]!.v * size);
  }
  ctx.closePath();
}

function drawUvDebugOverlay(ctx: CanvasRenderingContext2D, size: number): void {
  const cells = 16;
  const step = size / cells;
  ctx.save();
  for (let row = 0; row < cells; row++) {
    for (let col = 0; col < cells; col++) {
      ctx.fillStyle =
        (row + col) % 2 === 0
          ? 'rgba(24, 24, 27, 0.22)'
          : 'rgba(255, 255, 255, 0.26)';
      ctx.fillRect(col * step, row * step, step, step);
    }
  }

  ctx.strokeStyle = 'rgba(37, 99, 235, 0.72)';
  ctx.lineWidth = Math.max(1.5, size / 512);
  for (let i = 0; i <= cells; i++) {
    const pos = i * step;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(size, pos);
    ctx.stroke();
  }

  // Axis crosshairs & quadrant tags
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = Math.max(2, size / 320);
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  const fontSize = Math.round(size * 0.022);
  ctx.font = `700 ${fontSize}px ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#18181b';
  ctx.fillText('BACK (-Z / V=0)', size * 0.5, size * 0.08);
  ctx.fillText('FRONT (+Z / V=1)', size * 0.5, size * 0.92);
  ctx.fillText('LEFT (-X)', size * 0.08, size * 0.5);
  ctx.fillText('RIGHT (+X)', size * 0.92, size * 0.5);
  ctx.restore();
}

export interface RenderAtlasOptions {
  readonly variant: ProductVariantSpec;
  readonly panelColors: PanelColorMap;
  readonly layers: readonly CanvasLayer[];
  readonly uvDebugMode?: boolean;
  /** Draws 2D studio seam dashed lines & subtle panel labels (never enabled on 3D CanvasTexture) */
  readonly includeStudioGuides?: boolean;
  readonly showPanelLabels?: boolean;
  readonly highlightedPanel?: PanelId | null;
}

/**
 * Deterministic single-source-of-truth 2D/3D atlas renderer.
 * Draws the exact calibrated UV layout for the active tent GLB model.
 */
export function renderCanopyAtlas(
  canvas: HTMLCanvasElement,
  options: RenderAtlasOptions
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const size = canvas.width;
  const {
    variant,
    panelColors,
    layers,
    uvDebugMode = false,
    includeStudioGuides = false,
    showPanelLabels = false,
    highlightedPanel = null,
  } = options;

  ctx.save();
  ctx.clearRect(0, 0, size, size);

  // 1. Base bleed fill so no unmapped texel ever shows transparent or legacy color
  ctx.fillStyle = includeStudioGuides ? '#f4f4f5' : panelColors.front_peak;
  ctx.fillRect(0, 0, size, size);

  // 2. Paint each panel using bleedPolygon (for 3D) or outlinePolygon (for crisp 2D studio card)
  const paintOrder: readonly PanelId[] = [
    'front_valance',
    'back_valance',
    'left_valance',
    'right_valance',
    'front_peak',
    'back_peak',
    'left_peak',
    'right_peak',
    'center_cap',
  ];

  for (const panelId of paintOrder) {
    const spec = variant.panels[panelId];
    const poly = includeStudioGuides ? spec.outlinePolygon : spec.bleedPolygon;
    tracePolygon(ctx, poly, size);
    ctx.fillStyle = panelColors[panelId];
    ctx.fill();

    // Subtle fabric fold / seam line hint on 2D studio canvas
    if (includeStudioGuides && panelId !== 'center_cap') {
      ctx.save();
      ctx.strokeStyle =
        highlightedPanel === panelId
          ? '#2563eb'
          : isLightColor(panelColors[panelId])
            ? 'rgba(24, 24, 27, 0.34)'
            : 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth =
        highlightedPanel === panelId
          ? Math.max(2.5, size / 340)
          : Math.max(1.25, size / 680);
      if (highlightedPanel !== panelId) {
        ctx.setLineDash([size * 0.008, size * 0.006]);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  // 3. Optional UV debug grid (active on both 2D & 3D when toggled)
  if (uvDebugMode) {
    drawUvDebugOverlay(ctx, size);
  }

  // 4. Optional subtle directional panel labels in 2D studio mode (never on 3D or print file)
  if (includeStudioGuides && showPanelLabels) {
    const labelSize = Math.max(10, Math.round(size * 0.0145));
    ctx.save();
    ctx.font = `600 ${labelSize}px 'Inter', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const panelId of CUSTOMIZABLE_PANEL_IDS) {
      const spec = variant.panels[panelId];
      const cx = spec.placementAnchor.u * size;
      const cy = spec.placementAnchor.v * size;
      const isLight = isLightColor(panelColors[panelId]);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((spec.uprightRotationDeg * Math.PI) / 180);
      ctx.fillStyle = isLight
        ? 'rgba(24, 24, 27, 0.38)'
        : 'rgba(255, 255, 255, 0.46)';
      ctx.fillText(PANEL_DISPLAY_LABELS[panelId].toUpperCase(), 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  // 5. Render all visible text & image layers in exact z-order
  const scaleFactor = size / 1024;
  for (const layer of layers) {
    if (!layer.visible) continue;

    ctx.save();
    ctx.globalAlpha = layer.opacity;
    ctx.translate(layer.x * size, layer.y * size);
    ctx.rotate((layer.rotation * Math.PI) / 180);

    if (layer.type === 'text') {
      const fontWeight = layer.bold ? '700' : '400';
      const fontStyle = layer.italic ? 'italic' : 'normal';
      const px = Math.round(layer.fontSize * scaleFactor);
      ctx.font = `${fontStyle} ${fontWeight} ${px}px ${getFontCssFamily(layer.fontFamily)}`;
      ctx.fillStyle = layer.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const lines = layer.text.split('\n');
      const lineHeight = px * 1.18;
      const startY = -((lines.length - 1) * lineHeight) / 2;
      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i]!, 0, startY + i * lineHeight);
      }
    } else {
      const img = getCachedImage(layer.src);
      const drawW = layer.width * size;
      const drawH = layer.height * size;
      if (img) {
        ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      } else if (failedImageSet.has(layer.src)) {
        ctx.fillStyle = 'rgba(220, 38, 38, 0.14)';
        ctx.fillRect(-drawW / 2, -drawH / 2, drawW, drawH);
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = Math.max(1.5, scaleFactor * 2);
        ctx.strokeRect(-drawW / 2, -drawH / 2, drawW, drawH);
        ctx.fillStyle = '#dc2626';
        ctx.font = `600 ${Math.max(11, Math.round(14 * scaleFactor))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Image unavailable', 0, 0);
      } else {
        // Placeholder outline while image finishes async decode
        ctx.strokeStyle = 'rgba(24, 24, 27, 0.4)';
        ctx.lineWidth = Math.max(1.5, scaleFactor * 2);
        ctx.strokeRect(-drawW / 2, -drawH / 2, drawW, drawH);
      }
    }

    ctx.restore();
  }

  ctx.restore();
}

/**
 * Generates a print-ready high-resolution PNG data URL and a UV-guide layout PNG data URL.
 */
export async function exportAtlasSnapshots(
  variant: ProductVariantSpec,
  panelColors: PanelColorMap,
  layers: readonly CanvasLayer[]
): Promise<{ readonly printFile: string; readonly uvLayout: string }> {
  // Ensure all image layers are decoded before exporting
  await Promise.all(
    layers
      .filter((l) => l.type === 'image')
      .map((l) => preloadImage(l.src))
  );

  const printCanvas = document.createElement('canvas');
  printCanvas.width = 1024;
  printCanvas.height = 1024;
  renderCanopyAtlas(printCanvas, {
    variant,
    panelColors,
    layers,
    includeStudioGuides: false,
    uvDebugMode: false,
  });

  const uvCanvas = document.createElement('canvas');
  uvCanvas.width = 1024;
  uvCanvas.height = 1024;
  renderCanopyAtlas(uvCanvas, {
    variant,
    panelColors,
    layers,
    includeStudioGuides: true,
    showPanelLabels: true,
    uvDebugMode: false,
  });

  return {
    printFile: printCanvas.toDataURL('image/png'),
    uvLayout: uvCanvas.toDataURL('image/png'),
  };
}
