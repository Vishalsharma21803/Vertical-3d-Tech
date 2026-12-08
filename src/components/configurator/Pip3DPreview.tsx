import { useEffect, useRef, useState } from 'react';
import { Box, Maximize2 } from 'lucide-react';
import { Viewport3D } from '@/components/viewport3d/Viewport3D';
import { useConfiguratorStore } from '@/store/configuratorStore';
import { clampNumber } from '@/utils/safeNumber';

/**
 * Floating Picture-in-Picture live 3D tent preview displayed in the top-right corner during 2D mode.
 * Conditionally unmounts its WebGL context below 768px so mobile devices never run a hidden 0x0 Canvas.
 */
export function Pip3DPreview() {
  const setViewMode = useConfiguratorStore((s) => s.setViewMode);
  const [boxSize, setBoxSize] = useState(232);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(min-width: 768px)').matches
      : true
  );
  const resizeRef = useRef<{ startX: number; startY: number; startSize: number } | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const onChange = (e: MediaQueryListEvent): void => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent): void => {
      const r = resizeRef.current;
      if (!r) return;
      const delta = Math.max(r.startX - e.clientX, e.clientY - r.startY);
      setBoxSize(clampNumber(Math.round(r.startSize + delta), 176, 360));
    };

    const onPointerUp = (): void => {
      resizeRef.current = null;
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, []);

  if (!isDesktop) return null;

  return (
    <aside
      aria-label="Live 3D preview"
      style={{ width: `${boxSize}px`, height: `${boxSize}px` }}
      className="absolute top-4 right-4 z-20 rounded-[var(--radius-xl)] studio-floating overflow-hidden bg-[var(--color-bg-surface)]"
    >
      <Viewport3D compact registerCapture />

      <button
        type="button"
        onClick={() => setViewMode('3d')}
        title="Expand to full 3D view"
        className="absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-pill)] bg-[var(--color-brand-gold)] text-[var(--color-brand-gold-ink)] text-[11px] font-semibold shadow-sm hover:bg-[var(--color-brand-gold-hover)] cursor-pointer"
      >
        <Box className="w-3 h-3" aria-hidden="true" />
        <span>Open 3D</span>
        <Maximize2 className="w-2.5 h-2.5" aria-hidden="true" />
      </button>

      <button
        type="button"
        aria-label="Drag to resize 3D preview window"
        title="Drag to resize preview"
        onPointerDown={(e) => {
          e.preventDefault();
          resizeRef.current = {
            startX: e.clientX,
            startY: e.clientY,
            startSize: boxSize,
          };
        }}
        className="absolute bottom-1.5 left-1.5 z-10 w-6 h-6 flex items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink-primary)] hover:bg-[var(--color-bg-muted)] cursor-nesw-resize"
      >
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path
            d="M2 6L6 10M2 2L10 10"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </aside>
  );
}
