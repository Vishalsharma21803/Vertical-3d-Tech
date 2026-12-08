import { Eye, Redo2, RotateCcw, Tag, Undo2, ZoomIn, ZoomOut } from 'lucide-react';
import { useConfiguratorStore } from '@/store/configuratorStore';

export function BottomUtilityBar() {
  const pastCount = useConfiguratorStore((s) => s.past.length);
  const futureCount = useConfiguratorStore((s) => s.future.length);
  const canvasZoom = useConfiguratorStore((s) => s.canvasZoom);
  const uvDebugMode = useConfiguratorStore((s) => s.uvDebugMode);
  const showPanelLabels = useConfiguratorStore((s) => s.showPanelLabels);

  const undo = useConfiguratorStore((s) => s.undo);
  const redo = useConfiguratorStore((s) => s.redo);
  const setCanvasZoom = useConfiguratorStore((s) => s.setCanvasZoom);
  const toggleUvDebug = useConfiguratorStore((s) => s.toggleUvDebug);
  const togglePanelLabels = useConfiguratorStore((s) => s.togglePanelLabels);
  const resetDesign = useConfiguratorStore((s) => s.resetDesign);

  return (
    <div
      role="toolbar"
      aria-label="2D canvas utilities"
      className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-20 max-w-[calc(100vw-20px)] overflow-x-auto flex items-center gap-1 px-2 py-1.5 rounded-[var(--radius-pill)] studio-floating"
    >
      <button
        type="button"
        onClick={undo}
        disabled={pastCount === 0}
        title="Undo (Ctrl+Z)"
        aria-label="Undo"
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--radius-pill)] text-xs font-medium text-[var(--color-ink-secondary)] hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-ink-primary)] disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
      >
        <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">Undo</span>
      </button>

      <button
        type="button"
        onClick={redo}
        disabled={futureCount === 0}
        title="Redo (Ctrl+Shift+Z)"
        aria-label="Redo"
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--radius-pill)] text-xs font-medium text-[var(--color-ink-secondary)] hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-ink-primary)] disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
      >
        <Redo2 className="w-3.5 h-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">Redo</span>
      </button>

      <div className="w-px h-4 bg-[var(--color-border-subtle)] mx-0.5" aria-hidden="true" />

      <button
        type="button"
        onClick={() => setCanvasZoom(canvasZoom - 0.15)}
        disabled={canvasZoom <= 0.55}
        title="Zoom out"
        aria-label="Zoom out"
        className="p-1.5 rounded-[var(--radius-pill)] text-[var(--color-ink-secondary)] hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-ink-primary)] disabled:opacity-35 cursor-pointer"
      >
        <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={() => setCanvasZoom(1)}
        title="Reset zoom to fit"
        className="px-2 py-1 rounded-[var(--radius-pill)] text-xs font-medium text-[var(--color-ink-primary)] hover:bg-[var(--color-bg-muted)] cursor-pointer whitespace-nowrap"
      >
        {Math.abs(canvasZoom - 1) < 0.02
          ? 'Zoom: Fit'
          : `Zoom: ${Math.round(canvasZoom * 100)}%`}
      </button>

      <button
        type="button"
        onClick={() => setCanvasZoom(canvasZoom + 0.15)}
        disabled={canvasZoom >= 1.95}
        title="Zoom in"
        aria-label="Zoom in"
        className="p-1.5 rounded-[var(--radius-pill)] text-[var(--color-ink-secondary)] hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-ink-primary)] disabled:opacity-35 cursor-pointer"
      >
        <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
      </button>

      <div className="w-px h-4 bg-[var(--color-border-subtle)] mx-0.5" aria-hidden="true" />

      <button
        type="button"
        onClick={togglePanelLabels}
        aria-pressed={showPanelLabels}
        title="Toggle directional panel labels on 2D canvas"
        className={[
          'inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--radius-pill)] text-xs font-medium cursor-pointer transition-[background-color,color] duration-150',
          showPanelLabels
            ? 'bg-[var(--color-bg-muted)] text-[var(--color-ink-primary)]'
            : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-bg-muted)]',
        ].join(' ')}
      >
        <Tag className="w-3.5 h-3.5" aria-hidden="true" />
        <span className="hidden md:inline">Guides</span>
      </button>

      <button
        type="button"
        onClick={toggleUvDebug}
        aria-pressed={uvDebugMode}
        title="Toggle UV Debug Grid on 2D & 3D tent"
        className={[
          'inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--radius-pill)] text-xs font-medium cursor-pointer transition-[background-color,color] duration-150',
          uvDebugMode
            ? 'bg-[var(--color-accent-primary)] text-[var(--color-ink-inverse)]'
            : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-ink-primary)]',
        ].join(' ')}
      >
        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{uvDebugMode ? 'Debug Active' : 'Debug'}</span>
      </button>

      <button
        type="button"
        onClick={resetDesign}
        title="Reset colors and layers to defaults"
        aria-label="Reset canvas design"
        className="p-1.5 rounded-[var(--radius-pill)] text-[var(--color-ink-muted)] hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-danger)] cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
