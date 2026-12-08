import { useEffect, useRef, useState } from 'react';
import { preloadImage, renderCanopyAtlas } from '@/engine/atlasRenderer';
import { getDefaultProduct, getProductById, getProductVariant } from '@/products/registry';
import { useConfiguratorStore } from '@/store/configuratorStore';
import type { CanvasLayer, DesignSnapshot } from '@/types/configuration';
import { clampNumber } from '@/utils/safeNumber';
import { hitTestPanelByUV } from '@/utils/uvGeometry';
import { VALIDATION_LIMITS } from '@/constants/validation';

type HandleKind = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'rotate';

interface DragSession {
  readonly mode: 'move' | HandleKind;
  readonly layerId: string;
  readonly startPointerX: number;
  readonly startPointerY: number;
  readonly initialLayer: CanvasLayer;
  readonly snapshotBeforeDrag: DesignSnapshot;
  readonly moved: boolean;
}

const RESIZE_HANDLES: readonly {
  readonly id: Exclude<HandleKind, 'rotate'>;
  readonly leftPct: number;
  readonly topPct: number;
  readonly cursor: string;
}[] = [
  { id: 'nw', leftPct: 0, topPct: 0, cursor: 'nwse-resize' },
  { id: 'n', leftPct: 50, topPct: 0, cursor: 'ns-resize' },
  { id: 'ne', leftPct: 100, topPct: 0, cursor: 'nesw-resize' },
  { id: 'e', leftPct: 100, topPct: 50, cursor: 'ew-resize' },
  { id: 'se', leftPct: 100, topPct: 100, cursor: 'nwse-resize' },
  { id: 's', leftPct: 50, topPct: 100, cursor: 'ns-resize' },
  { id: 'sw', leftPct: 0, topPct: 100, cursor: 'nesw-resize' },
  { id: 'w', leftPct: 0, topPct: 50, cursor: 'ew-resize' },
];

function hitTestLayerAtUV(
  u: number,
  v: number,
  layers: readonly CanvasLayer[]
): CanvasLayer | null {
  for (let i = layers.length - 1; i >= 0; i--) {
    const layer = layers[i]!;
    if (!layer.visible) continue;
    const dx = u - layer.x;
    const dy = v - layer.y;
    const rad = (-layer.rotation * Math.PI) / 180;
    const localX = dx * Math.cos(rad) - dy * Math.sin(rad);
    const localY = dx * Math.sin(rad) + dy * Math.cos(rad);
    const halfW = Math.max(layer.width / 2, 0.035);
    const halfH = Math.max(layer.height / 2, 0.025);
    if (Math.abs(localX) <= halfW && Math.abs(localY) <= halfH) {
      return layer;
    }
  }
  return null;
}

export function Canvas2DEditor() {
  const productId = useConfiguratorStore((s) => s.productId);
  const size = useConfiguratorStore((s) => s.size);
  const panelColors = useConfiguratorStore((s) => s.panelColors);
  const layers = useConfiguratorStore((s) => s.layers);
  const selectedLayerId = useConfiguratorStore((s) => s.selectedLayerId);
  const selectedColorTarget = useConfiguratorStore((s) => s.selectedColorTarget);
  const uvDebugMode = useConfiguratorStore((s) => s.uvDebugMode);
  const showPanelLabels = useConfiguratorStore((s) => s.showPanelLabels);
  const canvasZoom = useConfiguratorStore((s) => s.canvasZoom);

  const selectLayer = useConfiguratorStore((s) => s.selectLayer);
  const updateLayer = useConfiguratorStore((s) => s.updateLayer);
  const commitLayerTransform = useConfiguratorStore((s) => s.commitLayerTransform);
  const deleteLayer = useConfiguratorStore((s) => s.deleteLayer);
  const setSelectedColorTarget = useConfiguratorStore((s) => s.setSelectedColorTarget);
  const setActivePlacementPanel = useConfiguratorStore((s) => s.setActivePlacementPanel);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragSession | null>(null);
  const [imageTick, setImageTick] = useState(0);

  const product = getProductById(productId) ?? getDefaultProduct();
  const variant = getProductVariant(product, size);

  const highlightedPanel =
    selectedColorTarget !== 'all_parts' &&
    selectedColorTarget !== 'all_valances' &&
    selectedColorTarget !== 'all_peaks'
      ? selectedColorTarget
      : null;

  // Render 2D UV studio canvas whenever design state updates
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderCanopyAtlas(canvas, {
      variant,
      panelColors,
      layers,
      uvDebugMode,
      includeStudioGuides: true,
      showPanelLabels,
      highlightedPanel,
    });
  }, [variant, panelColors, layers, uvDebugMode, showPanelLabels, highlightedPanel, imageTick]);

  // Preload uploaded images so 2D canvas redraws cleanly once loaded
  useEffect(() => {
    const imageLayers = layers.filter((l) => l.type === 'image');
    if (imageLayers.length === 0) return;
    let active = true;
    Promise.all(imageLayers.map((l) => preloadImage(l.src))).then(() => {
      if (active) setImageTick((n) => n + 1);
    });
    return () => {
      active = false;
    };
  }, [layers]);

  // Keyboard shortcuts (Delete layer, Arrow nudge; Ctrl+Z/Shift+Z handled globally in ConfiguratorStudio)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      const target = e.target as HTMLElement | null;
      const isEditingInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isEditingInput) return;

      if (!selectedLayerId) return;
      const activeLayer = layers.find((l) => l.id === selectedLayerId);
      if (!activeLayer) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteLayer(selectedLayerId);
      } else if (
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight'
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 0.02 : 0.005;
        const dx = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0;
        const dy = e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0;
        updateLayer(
          selectedLayerId,
          {
            x: clampNumber(activeLayer.x + dx, 0.03, 0.97),
            y: clampNumber(activeLayer.y + dy, 0.03, 0.97),
          },
          true
        );
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedLayerId, layers, deleteLayer, updateLayer]);

  // Global pointer move / up listeners for smooth dragging, resizing & rotation
  useEffect(() => {
    const onPointerMove = (e: PointerEvent): void => {
      const drag = dragRef.current;
      const stage = stageRef.current;
      if (!drag || !stage) return;

      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const du = (e.clientX - drag.startPointerX) / rect.width;
      const dv = (e.clientY - drag.startPointerY) / rect.height;

      if (drag.mode === 'move') {
        const nextX = clampNumber(drag.initialLayer.x + du, 0.03, 0.97);
        const nextY = clampNumber(drag.initialLayer.y + dv, 0.03, 0.97);
        updateLayer(drag.layerId, { x: nextX, y: nextY }, false);
        dragRef.current = { ...drag, moved: true };
        return;
      }

      if (drag.mode === 'rotate') {
        const centerX = rect.left + drag.initialLayer.x * rect.width;
        const centerY = rect.top + drag.initialLayer.y * rect.height;
        const angleRad = Math.atan2(e.clientY - centerY, e.clientX - centerX);
        let deg = (angleRad * 180) / Math.PI + 90;
        if (e.shiftKey) {
          deg = Math.round(deg / 15) * 15;
        }
        // Normalize to [-180, 180]
        while (deg > 180) deg -= 360;
        while (deg < -180) deg += 360;
        updateLayer(drag.layerId, { rotation: Math.round(deg) }, false);
        dragRef.current = { ...drag, moved: true };
        return;
      }

      // 8-handle resize in local rotated frame
      const rad = (-drag.initialLayer.rotation * Math.PI) / 180;
      const localDu = du * Math.cos(rad) - dv * Math.sin(rad);
      const localDv = du * Math.sin(rad) + dv * Math.cos(rad);

      let nextW = drag.initialLayer.width;
      let nextH = drag.initialLayer.height;

      const signX = drag.mode.includes('e') ? 1 : drag.mode.includes('w') ? -1 : 0;
      const signY = drag.mode.includes('s') ? 1 : drag.mode.includes('n') ? -1 : 0;

      if (signX !== 0) nextW = drag.initialLayer.width + signX * localDu * 2;
      if (signY !== 0) nextH = drag.initialLayer.height + signY * localDv * 2;

      // Preserve aspect ratio on corner drag for images
      if (drag.initialLayer.type === 'image' && signX !== 0 && signY !== 0) {
        const aspect =
          drag.initialLayer.naturalWidth /
          Math.max(1, drag.initialLayer.naturalHeight);
        nextH = nextW / aspect;
      }

      nextW = clampNumber(
        nextW,
        VALIDATION_LIMITS.minLayerScale,
        VALIDATION_LIMITS.maxLayerScale
      );
      nextH = clampNumber(
        nextH,
        VALIDATION_LIMITS.minLayerScale,
        VALIDATION_LIMITS.maxLayerScale
      );

      if (drag.initialLayer.type === 'text') {
        const ratio = nextH / Math.max(0.02, drag.initialLayer.height);
        const scaledFont = Math.round(
          clampNumber(
            drag.initialLayer.fontSize * ratio,
            VALIDATION_LIMITS.minFontSize,
            VALIDATION_LIMITS.maxFontSize
          )
        );
        updateLayer(
          drag.layerId,
          { width: nextW, height: nextH, fontSize: scaledFont },
          false
        );
      } else {
        updateLayer(drag.layerId, { width: nextW, height: nextH }, false);
      }

      dragRef.current = { ...drag, moved: true };
    };

    const onPointerUp = (): void => {
      const drag = dragRef.current;
      if (!drag) return;
      if (drag.moved) {
        commitLayerTransform(drag.snapshotBeforeDrag);
      }
      dragRef.current = null;
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [updateLayer, commitLayerTransform]);

  const startDrag = (
    e: React.PointerEvent,
    layer: CanvasLayer,
    mode: 'move' | HandleKind
  ): void => {
    e.stopPropagation();
    e.preventDefault();
    selectLayer(layer.id);
    dragRef.current = {
      mode,
      layerId: layer.id,
      startPointerX: e.clientX,
      startPointerY: e.clientY,
      initialLayer: { ...layer },
      snapshotBeforeDrag: {
        panelColors: { ...panelColors },
        layers: layers.map((l) => ({ ...l })),
      },
      moved: false,
    };
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>): void => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const u = (e.clientX - rect.left) / rect.width;
    const v = (e.clientY - rect.top) / rect.height;

    const hitLayer = hitTestLayerAtUV(u, v, layers);
    if (hitLayer) {
      startDrag(e, hitLayer, 'move');
      return;
    }

    selectLayer(null);
    const panelId = hitTestPanelByUV(u, v, variant.panels);
    if (panelId) {
      setSelectedColorTarget(panelId);
      setActivePlacementPanel(panelId);
    }
  };

  const selectedLayer = layers.find((l) => l.id === selectedLayerId) ?? null;

  return (
    <div className="relative h-full w-full flex items-center justify-center overflow-hidden p-4 sm:p-8 select-none">
      <div
        className="transition-transform duration-150 ease-out"
        style={{ transform: `scale(${canvasZoom})` }}
      >
        <div
          ref={stageRef}
          tabIndex={0}
          onPointerDown={handleStagePointerDown}
          role="application"
          aria-label="2D canopy UV design canvas"
          className="relative w-[min(82vw,54vh,620px)] sm:w-[min(74vw,68vh,620px)] aspect-square rounded-[var(--radius-xl)] studio-floating cursor-crosshair bg-[var(--color-bg-surface)]"
        >
          <canvas
            ref={canvasRef}
            width={1024}
            height={1024}
            className="block w-full h-full pointer-events-none rounded-[var(--radius-xl)]"
          />

          {/* Interactive Transform Box (8 resize handles + top rotation knob) */}
          {selectedLayer && selectedLayer.visible ? (
            <div
              onPointerDown={(e) => startDrag(e, selectedLayer, 'move')}
              style={{
                left: `${selectedLayer.x * 100}%`,
                top: `${selectedLayer.y * 100}%`,
                width: `${Math.max(selectedLayer.width, 0.06) * 100}%`,
                height: `${Math.max(selectedLayer.height, 0.045) * 100}%`,
                transform: `translate(-50%, -50%) rotate(${selectedLayer.rotation}deg)`,
              }}
              className="absolute border-[1.5px] border-[var(--color-selection)] bg-[var(--color-selection-soft)] cursor-move"
            >
              {/* Rotation stem + circular knob */}
              <div className="absolute left-1/2 -top-7 -translate-x-1/2 flex flex-col items-center pointer-events-none">
                <button
                  type="button"
                  aria-label="Drag to rotate selected layer (hold Shift for 15 degree snap)"
                  onPointerDown={(e) => startDrag(e, selectedLayer, 'rotate')}
                  title="Drag to rotate (hold Shift to snap 15°)"
                  className="pointer-events-auto w-3.5 h-3.5 rounded-full bg-[var(--color-bg-surface)] border-2 border-[var(--color-selection)] shadow-sm cursor-grab active:cursor-grabbing p-0"
                />
                <div className="w-px h-3.5 bg-[var(--color-selection)]" aria-hidden="true" />
              </div>

              {/* 8 square resize handles */}
              {RESIZE_HANDLES.map((handle) => (
                <div
                  key={handle.id}
                  onPointerDown={(e) => startDrag(e, selectedLayer, handle.id)}
                  style={{
                    left: `${handle.leftPct}%`,
                    top: `${handle.topPct}%`,
                    cursor: handle.cursor,
                  }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-[2px] bg-[var(--color-bg-surface)] border-[1.5px] border-[var(--color-selection)] shadow-xs"
                />
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
