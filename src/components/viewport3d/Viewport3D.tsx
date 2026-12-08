import { Component, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { AlertCircle, Loader2, RotateCcw } from 'lucide-react';
import { CAMERA_PRESETS } from '@/constants/camera';
import { PANEL_DISPLAY_LABELS } from '@/constants/panels';
import { getDefaultProduct, getProductById, getProductVariant } from '@/products/registry';
import { useConfiguratorStore } from '@/store/configuratorStore';
import type { PanelId } from '@/types/product';
import { CameraRig } from './CameraRig';
import { TentScene } from './TentScene';

interface ViewportErrorBoundaryProps {
  readonly resetKey: string;
  readonly onRetry: () => void;
  readonly children: ReactNode;
}

interface ViewportErrorBoundaryState {
  readonly hasError: boolean;
  readonly message: string;
}

class ViewportErrorBoundary extends Component<
  ViewportErrorBoundaryProps,
  ViewportErrorBoundaryState
> {
  state: ViewportErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: unknown): ViewportErrorBoundaryState {
    return {
      hasError: true,
      message:
        error instanceof Error
          ? error.message
          : 'Failed to load 3D tent model or initialize WebGL.',
    };
  }

  componentDidUpdate(prevProps: ViewportErrorBoundaryProps): void {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, message: '' });
    }
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="h-full w-full flex flex-col items-center justify-center gap-3 p-6 text-center bg-[var(--color-bg-canvas)]"
        >
          <AlertCircle className="w-8 h-8 text-[var(--color-danger)]" aria-hidden="true" />
          <div className="max-w-sm">
            <p className="text-sm font-semibold text-[var(--color-ink-primary)]">
              3D Preview Unavailable
            </p>
            <p className="mt-1 text-xs text-[var(--color-ink-secondary)]">
              {this.state.message}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, message: '' });
              this.props.onRetry();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-[var(--radius-md)] bg-[var(--color-accent-primary)] text-[var(--color-ink-inverse)] hover:bg-[var(--color-accent-primary-hover)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Retry 3D Model
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export interface Viewport3DProps {
  readonly compact?: boolean;
  readonly registerCapture?: boolean;
}

export function Viewport3D({
  compact = false,
  registerCapture = true,
}: Viewport3DProps) {
  const productId = useConfiguratorStore((s) => s.productId);
  const size = useConfiguratorStore((s) => s.size);
  const frame = useConfiguratorStore((s) => s.frame);
  const sideWalls = useConfiguratorStore((s) => s.sideWalls);
  const halfWalls = useConfiguratorStore((s) => s.halfWalls);
  const cameraPreset = useConfiguratorStore((s) => s.cameraPreset);
  const setCameraPreset = useConfiguratorStore((s) => s.setCameraPreset);
  const setSelectedColorTarget = useConfiguratorStore((s) => s.setSelectedColorTarget);
  const setActiveTab = useConfiguratorStore((s) => s.setActiveTab);
  const setStatusBanner = useConfiguratorStore((s) => s.setStatusBanner);

  const [retryCount, setRetryCount] = useState(0);
  const [loadedModelUrl, setLoadedModelUrl] = useState<string | null>(null);

  const product = getProductById(productId) ?? getDefaultProduct();
  const variant = getProductVariant(product, size);
  const modelLoaded = loadedModelUrl === variant.modelUrl;

  useEffect(() => {
    setLoadedModelUrl((prev) => (prev === variant.modelUrl ? prev : null));
  }, [variant.modelUrl]);

  const handleModelReady = useCallback(() => {
    setLoadedModelUrl(variant.modelUrl);
  }, [variant.modelUrl]);

  const handlePanelClick = useCallback(
    (panelId: Exclude<PanelId, 'center_cap'>) => {
      if (compact) return;
      setSelectedColorTarget(panelId);
      setActiveTab('background');
      setStatusBanner(
        `Selected ${PANEL_DISPLAY_LABELS[panelId]} — pick a color or switch to Text/Uploads to place artwork.`
      );
    },
    [compact, setSelectedColorTarget, setActiveTab, setStatusBanner]
  );

  return (
    <div className="relative h-full w-full overflow-hidden">
      <ViewportErrorBoundary
        resetKey={`${variant.modelUrl}-${retryCount}`}
        onRetry={() => setRetryCount((n) => n + 1)}
      >
        <Canvas
          shadows
          dpr={compact ? [1, 1.5] : [1, 2]}
          gl={{
            antialias: true,
            preserveDrawingBuffer: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
          }}
          camera={{
            fov: 38,
            near: 0.1,
            far: 100,
            position: [
              variant.cameraDistance * 0.78,
              variant.footprint.peakTopY * 0.48 + variant.cameraDistance * 0.42,
              variant.cameraDistance * 0.85,
            ],
          }}
        >
          <ambientLight intensity={0.45} />
          <directionalLight
            position={[4.5, 7, 5]}
            intensity={1.35}
            castShadow
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
            shadow-bias={-0.0004}
          />
          <directionalLight position={[-4, 4, -4]} intensity={0.55} />

          {/* Procedural zero-network studio softbox environment */}
          <Environment resolution={256}>
            <Lightformer
              form="rect"
              intensity={2.2}
              position={[0, 6, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={[10, 10, 1]}
            />
            <Lightformer
              form="rect"
              intensity={1.1}
              position={[6, 3, 4]}
              rotation={[0, -Math.PI / 3, 0]}
              scale={[6, 4, 1]}
            />
            <Lightformer
              form="rect"
              intensity={0.9}
              position={[-6, 3, -4]}
              rotation={[0, (Math.PI * 2) / 3, 0]}
              scale={[6, 4, 1]}
            />
          </Environment>

          <Suspense fallback={null}>
            <TentScene
              interactive={!compact}
              registerCapture={registerCapture}
              textureResolution={compact ? 1024 : 2048}
              onModelReady={handleModelReady}
              onPanelClick={handlePanelClick}
            />
          </Suspense>

          <ContactShadows
            key={`${size}-${frame}-${sideWalls}-${halfWalls}`}
            frames={1}
            position={[0, 0.002, 0]}
            opacity={0.34}
            scale={variant.footprint.halfWidth * 4.2}
            blur={2.1}
            far={3.5}
          />

          <CameraRig
            preset={compact ? 'orbit' : cameraPreset}
            variant={variant}
            enablePan={!compact}
            autoRotate={false}
          />
        </Canvas>
      </ViewportErrorBoundary>

      {!modelLoaded ? (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[var(--color-bg-canvas)]/70"
        >
          <div className="flex items-center gap-2 px-3 py-2 rounded-[var(--radius-pill)] studio-panel text-xs font-medium text-[var(--color-ink-secondary)]">
            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            Loading {variant.shortLabel} 3D model...
          </div>
        </div>
      ) : null}

      {/* Camera Presets Bar (Full 3D mode only, matching reference top-right pill) */}
      {!compact ? (
        <>
          <div
            role="group"
            aria-label="3D camera view presets"
            className="absolute top-3 sm:top-4 right-3 sm:right-4 z-10 max-w-[calc(100vw-112px)] overflow-x-auto flex items-center gap-0.5 p-1 rounded-[var(--radius-pill)] studio-floating"
          >
            {CAMERA_PRESETS.map((preset) => {
              const active = cameraPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setCameraPreset(preset.id)}
                  aria-pressed={active}
                  className={[
                    'px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-[var(--radius-pill)] cursor-pointer transition-[background-color,color] duration-150 whitespace-nowrap',
                    active
                      ? 'bg-[var(--color-accent-primary)] text-[var(--color-ink-inverse)]'
                      : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-ink-primary)]',
                  ].join(' ')}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-10 hidden sm:flex items-center gap-2 px-4 py-2 rounded-[var(--radius-pill)] studio-floating text-xs text-[var(--color-ink-secondary)] whitespace-nowrap">
            <span>Left-Click &amp; Drag to Rotate</span>
            <span className="opacity-35">|</span>
            <span>Scroll to Zoom</span>
            <span className="opacity-35">|</span>
            <span>Right-Click &amp; Drag to Pan</span>
            <span className="opacity-35">|</span>
            <span>Click Panel to Customize</span>
          </div>
        </>
      ) : null}
    </div>
  );
}
