import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { Box, Loader2, Rotate3d, Sparkles } from 'lucide-react';
import { CameraRig } from '@/components/viewport3d/CameraRig';
import { TentScene } from '@/components/viewport3d/TentScene';
import { createDefaultPanelColors, DEFAULT_CANOPY_COLOR } from '@/constants/panels';
import { getDefaultProduct, getProductVariant } from '@/products/registry';
import type { CanvasLayer, PanelColorMap } from '@/types/configuration';
import type {
  CameraPresetId,
  FrameOptionId,
  HalfWallOptionId,
  SideWallOptionId,
  TentSizeId,
} from '@/types/product';

export interface StorefrontProductPreviewProps {
  readonly size: TentSizeId;
  readonly frame: FrameOptionId;
  readonly sideWalls: SideWallOptionId;
  readonly halfWalls: HalfWallOptionId;
  readonly panelColors?: PanelColorMap;
  readonly layers?: readonly CanvasLayer[];
  readonly activeAngle: CameraPresetId;
  readonly onSelectAngle: (angle: CameraPresetId) => void;
  readonly paused: boolean;
  readonly onOpenCustomizer: () => void;
}

const GALLERY_ANGLES: readonly {
  readonly id: CameraPresetId;
  readonly label: string;
}[] = [
  { id: 'orbit', label: '360° View' },
  { id: 'front', label: 'Front' },
  { id: 'back', label: 'Back' },
  { id: 'left', label: 'Left' },
  { id: 'right', label: 'Right' },
];

/**
 * Live interactive 3D product gallery for the Apex Displays storefront PDP.
 * Reacts immediately to every variant/option click (tent size, frame kit, LED frame, single/double walls, half walls)
 * and renders any saved custom artwork/colors in real time.
 */
export function StorefrontProductPreview({
  size,
  frame,
  sideWalls,
  halfWalls,
  panelColors,
  layers,
  activeAngle,
  onSelectAngle,
  paused,
  onOpenCustomizer,
}: StorefrontProductPreviewProps) {
  const product = getDefaultProduct();
  const variant = getProductVariant(product, size);
  const [loadedModelUrl, setLoadedModelUrl] = useState<string | null>(null);

  const resolvedColors = useMemo(
    () => panelColors ?? createDefaultPanelColors(DEFAULT_CANOPY_COLOR),
    [panelColors]
  );
  const resolvedLayers = useMemo(() => layers ?? [], [layers]);

  const modelLoaded = loadedModelUrl === variant.modelUrl;

  useEffect(() => {
    setLoadedModelUrl((prev) => (prev === variant.modelUrl ? prev : null));
  }, [variant.modelUrl]);

  const handleModelReady = useCallback(() => {
    setLoadedModelUrl(variant.modelUrl);
  }, [variant.modelUrl]);

  const isLightUp = frame === 'light_up_frame';

  // Human-readable active hardware summary pill shown inside the gallery
  const frameLabel =
    product.frameOptions.find((f) => f.id === frame)?.shortLabel ?? frame;
  const wallLabel =
    sideWalls !== 'none'
      ? product.sideWallOptions.find((s) => s.id === sideWalls)?.shortLabel
      : halfWalls !== 'none'
        ? product.halfWallOptions.find((h) => h.id === halfWalls)?.shortLabel
        : 'Open 4-Sided';

  return (
    <div className="space-y-4">
      {/* Main Studio Stage */}
      <div
        className={[
          'relative aspect-square rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] overflow-hidden transition-[background-color] duration-300',
          isLightUp
            ? 'bg-[#14161f]'
            : 'studio-grid-bg',
        ].join(' ')}
      >
        {/* Top-left live variant status pill */}
        <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-1.5 max-w-[65%]">
          <span
            className={[
              'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-pill)] text-[11px] font-semibold backdrop-blur-sm border',
              isLightUp
                ? 'bg-black/55 text-[#fde68a] border-[#fde68a]/30'
                : 'bg-[var(--color-bg-surface)]/90 text-[var(--color-ink-primary)] border-[var(--color-border-subtle)]',
            ].join(' ')}
          >
            {isLightUp ? (
              <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
            ) : (
              <Rotate3d className="w-3 h-3 shrink-0 text-[var(--color-brand-gold)]" aria-hidden="true" />
            )}
            <span className="truncate">
              {variant.shortLabel} · {frameLabel}
            </span>
          </span>
          {wallLabel ? (
            <span
              className={[
                'px-2.5 py-1 rounded-[var(--radius-pill)] text-[11px] font-medium backdrop-blur-sm border',
                isLightUp
                  ? 'bg-black/45 text-[#e4e4e7] border-white/15'
                  : 'bg-[var(--color-bg-surface)]/90 text-[var(--color-ink-secondary)] border-[var(--color-border-subtle)]',
              ].join(' ')}
            >
              {wallLabel}
            </span>
          ) : null}
        </div>

        {/* Top-right Customize CTA */}
        <button
          type="button"
          onClick={onOpenCustomizer}
          className="absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-pill)] bg-[var(--color-brand-gold)] hover:bg-[var(--color-brand-gold-hover)] text-[var(--color-brand-gold-ink)] text-xs font-semibold shadow-sm cursor-pointer"
        >
          <Box className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Customize</span>
        </button>

        {/* Live 3D WebGL Preview (unmounted cleanly while fullscreen iframe modal is open) */}
        {!paused ? (
          <Canvas
            shadows
            dpr={[1, 2]}
            gl={{
              antialias: true,
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: isLightUp ? 0.92 : 1.06,
            }}
            camera={{
              fov: 36,
              near: 0.1,
              far: 100,
              position: [
                variant.cameraDistance * 0.92,
                variant.footprint.peakTopY * 0.48 + variant.cameraDistance * 0.48,
                variant.cameraDistance * 1.02,
              ],
            }}
          >
            <ambientLight intensity={isLightUp ? 0.24 : 0.48} />
            <directionalLight
              position={[4.5, 7, 5]}
              intensity={isLightUp ? 0.65 : 1.35}
              castShadow
              shadow-mapSize-width={1024}
              shadow-mapSize-height={1024}
              shadow-bias={-0.0004}
            />
            <directionalLight
              position={[-4, 4, -4]}
              intensity={isLightUp ? 0.3 : 0.55}
            />

            <Environment resolution={256}>
              <Lightformer
                form="rect"
                intensity={isLightUp ? 0.8 : 2.1}
                position={[0, 6, 0]}
                rotation={[Math.PI / 2, 0, 0]}
                scale={[10, 10, 1]}
              />
              <Lightformer
                form="rect"
                intensity={isLightUp ? 0.5 : 1.1}
                position={[6, 3, 4]}
                rotation={[0, -Math.PI / 3, 0]}
                scale={[6, 4, 1]}
              />
              <Lightformer
                form="rect"
                intensity={isLightUp ? 0.4 : 0.9}
                position={[-6, 3, -4]}
                rotation={[0, (Math.PI * 2) / 3, 0]}
                scale={[6, 4, 1]}
              />
            </Environment>

            <Suspense fallback={null}>
              <TentScene
                interactive={false}
                registerCapture={false}
                textureResolution={1024}
                onModelReady={handleModelReady}
                overrides={{
                  productId: product.id,
                  size,
                  frame,
                  sideWalls,
                  halfWalls,
                  panelColors: resolvedColors,
                  layers: resolvedLayers,
                  uvDebugMode: false,
                }}
              />
            </Suspense>

            <ContactShadows
              key={`${size}-${frame}-${sideWalls}-${halfWalls}`}
              frames={1}
              position={[0, 0.002, 0]}
              opacity={isLightUp ? 0.55 : 0.34}
              scale={variant.footprint.halfWidth * 4.2}
              blur={2.1}
              far={3.5}
            />

            <CameraRig
              preset={activeAngle}
              variant={{
                ...variant,
                cameraDistance: variant.cameraDistance * 1.16,
              }}
              enablePan={false}
              autoRotate={activeAngle === 'orbit'}
            />
          </Canvas>
        ) : null}

        {/* Loading Pill while switching GLB sizes */}
        {!paused && !modelLoaded ? (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[var(--color-bg-canvas)]/60"
          >
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-[var(--radius-pill)] studio-panel text-xs font-medium text-[var(--color-ink-secondary)]">
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              <span>Loading {variant.shortLabel} preview...</span>
            </div>
          </div>
        ) : null}

        {/* Bottom drag hint */}
        <div
          className={[
            'pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-[var(--radius-pill)] text-[11px] font-medium whitespace-nowrap backdrop-blur-sm border',
            isLightUp
              ? 'bg-black/50 text-[#d4d4d8] border-white/15'
              : 'bg-[var(--color-bg-surface)]/85 text-[var(--color-ink-muted)] border-[var(--color-border-subtle)]',
          ].join(' ')}
        >
          Drag to rotate 360° · Live hardware preview
        </div>
      </div>

      {/* Angle Preset Strip below Hero */}
      <div
        role="group"
        aria-label="Product preview angles"
        className="grid grid-cols-5 gap-2"
      >
        {GALLERY_ANGLES.map((angle) => {
          const active = activeAngle === angle.id;
          return (
            <button
              key={angle.id}
              type="button"
              onClick={() => onSelectAngle(angle.id)}
              aria-pressed={active}
              className={[
                'py-2 px-2 rounded-[var(--radius-md)] border text-xs font-medium cursor-pointer transition-[background-color,border-color,color] duration-150',
                active
                  ? 'bg-[var(--color-accent-primary)] text-[var(--color-ink-inverse)] border-[var(--color-accent-primary)]'
                  : 'bg-[var(--color-bg-subtle)] text-[var(--color-ink-secondary)] border-[var(--color-border-subtle)] hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-ink-primary)]',
              ].join(' ')}
            >
              {angle.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
