import type { PanelId, PanelUVSpec, UVPoint } from '@/types/product';

/**
 * Ray-casting point-in-polygon test in normalized UV [0..1] space.
 */
export function isPointInPolygon(point: UVPoint, polygon: readonly UVPoint[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const pi = polygon[i]!;
    const pj = polygon[j]!;
    const intersects =
      pi.v > point.v !== pj.v > point.v &&
      point.u < ((pj.u - pi.u) * (point.v - pi.v)) / (pj.v - pi.v + 1e-12) + pi.u;
    if (intersects) inside = !inside;
  }
  return inside;
}

/**
 * Given a UV hit coordinate (from 3D raycast or 2D canvas click), returns the matching PanelId.
 */
export function hitTestPanelByUV(
  u: number,
  v: number,
  panels: Record<PanelId, PanelUVSpec>
): Exclude<PanelId, 'center_cap'> | null {
  const candidates: Exclude<PanelId, 'center_cap'>[] = [
    'front_valance',
    'back_valance',
    'left_valance',
    'right_valance',
    'front_peak',
    'back_peak',
    'left_peak',
    'right_peak',
  ];

  // First check exact outline polygon
  for (const id of candidates) {
    if (isPointInPolygon({ u, v }, panels[id].outlinePolygon)) {
      return id;
    }
  }

  // Fallback to bleed polygon for seam/edge clicks
  for (const id of candidates) {
    if (isPointInPolygon({ u, v }, panels[id].bleedPolygon)) {
      return id;
    }
  }

  return null;
}

export function formatCurrencyUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
