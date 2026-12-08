import type { PanelId, PanelUVSpec, UVPoint } from '@/types/product';

interface SymmetricUVCalibration {
  /** Center apex UV */
  readonly cx: number;
  readonly cy: number;
  /** Visible peak base span along horizontal/vertical axis */
  readonly frontSpan: readonly [number, number];
  readonly backSpan: readonly [number, number];
  readonly leftSpan: readonly [number, number];
  readonly rightSpan: readonly [number, number];
  /** Distance from edge where peak meets valance */
  readonly topSeamV: number;
  readonly bottomSeamV: number;
  readonly leftSeamU: number;
  readonly rightSeamU: number;
  /** Outer valance boundary */
  readonly topOuterV: number;
  readonly bottomOuterV: number;
  readonly leftOuterU: number;
  readonly rightOuterU: number;
  /** True for Tent_8_8 where the 4 peaks meet continuously along the 45-degree diagonals */
  readonly planarMiter: boolean;
}

function buildPanelSpec(
  id: PanelId,
  label: string,
  shortLabel: string,
  kind: 'peak' | 'valance' | 'cap',
  uprightRotationDeg: number,
  outlinePolygon: readonly UVPoint[],
  bleedPolygon: readonly UVPoint[],
  placementAnchor: UVPoint
): PanelUVSpec {
  const us = outlinePolygon.map((p) => p.u);
  const vs = outlinePolygon.map((p) => p.v);
  return {
    id,
    label,
    shortLabel,
    kind,
    uprightRotationDeg,
    outlinePolygon,
    bleedPolygon,
    placementAnchor,
    bounds: {
      uMin: Math.min(...us),
      uMax: Math.max(...us),
      vMin: Math.min(...vs),
      vMax: Math.max(...vs),
    },
  };
}

function createCalibratedPanels(cal: SymmetricUVCalibration): Record<PanelId, PanelUVSpec> {
  const {
    cx,
    cy,
    frontSpan,
    backSpan,
    leftSpan,
    rightSpan,
    topSeamV,
    bottomSeamV,
    leftSeamU,
    rightSeamU,
    topOuterV,
    bottomOuterV,
    leftOuterU,
    rightOuterU,
    planarMiter,
  } = cal;

  // For planar miter (8x8), the triangular peak corners extend to the diagonal intersection
  const fU0 = planarMiter ? leftSeamU : frontSpan[0];
  const fU1 = planarMiter ? rightSeamU : frontSpan[1];
  const bU0 = planarMiter ? leftSeamU : backSpan[0];
  const bU1 = planarMiter ? rightSeamU : backSpan[1];
  const lV0 = planarMiter ? topSeamV : leftSpan[0];
  const lV1 = planarMiter ? bottomSeamV : leftSpan[1];
  const rV0 = planarMiter ? topSeamV : rightSpan[0];
  const rV1 = planarMiter ? bottomSeamV : rightSpan[1];

  const pad = 0.015;

  return {
    front_peak: buildPanelSpec(
      'front_peak',
      'Front Peak',
      'Front Peak',
      'peak',
      0,
      [
        { u: cx, v: cy },
        { u: fU1, v: bottomSeamV },
        { u: fU0, v: bottomSeamV },
      ],
      [
        { u: cx, v: cy },
        { u: Math.min(1, fU1 + (planarMiter ? 0 : pad * 2.5)), v: bottomSeamV },
        { u: Math.max(0, fU0 - (planarMiter ? 0 : pad * 2.5)), v: bottomSeamV },
      ],
      { u: cx, v: cy + (bottomSeamV - cy) * 0.64 }
    ),
    back_peak: buildPanelSpec(
      'back_peak',
      'Back Peak',
      'Back Peak',
      'peak',
      180,
      [
        { u: cx, v: cy },
        { u: bU0, v: topSeamV },
        { u: bU1, v: topSeamV },
      ],
      [
        { u: cx, v: cy },
        { u: Math.max(0, bU0 - (planarMiter ? 0 : pad * 2.5)), v: topSeamV },
        { u: Math.min(1, bU1 + (planarMiter ? 0 : pad * 2.5)), v: topSeamV },
      ],
      { u: cx, v: cy - (cy - topSeamV) * 0.64 }
    ),
    right_peak: buildPanelSpec(
      'right_peak',
      'Right Peak',
      'Right Peak',
      'peak',
      -90,
      [
        { u: cx, v: cy },
        { u: rightSeamU, v: rV0 },
        { u: rightSeamU, v: rV1 },
      ],
      [
        { u: cx, v: cy },
        { u: rightSeamU, v: Math.max(0, rV0 - (planarMiter ? 0 : pad * 2.5)) },
        { u: rightSeamU, v: Math.min(1, rV1 + (planarMiter ? 0 : pad * 2.5)) },
      ],
      { u: cx + (rightSeamU - cx) * 0.64, v: cy }
    ),
    left_peak: buildPanelSpec(
      'left_peak',
      'Left Peak',
      'Left Peak',
      'peak',
      90,
      [
        { u: cx, v: cy },
        { u: leftSeamU, v: lV1 },
        { u: leftSeamU, v: lV0 },
      ],
      [
        { u: cx, v: cy },
        { u: leftSeamU, v: Math.min(1, lV1 + (planarMiter ? 0 : pad * 2.5)) },
        { u: leftSeamU, v: Math.max(0, lV0 - (planarMiter ? 0 : pad * 2.5)) },
      ],
      { u: cx - (cx - leftSeamU) * 0.64, v: cy }
    ),
    front_valance: buildPanelSpec(
      'front_valance',
      'Front Valance',
      'Front Val.',
      'valance',
      0,
      [
        { u: frontSpan[0], v: bottomSeamV },
        { u: frontSpan[1], v: bottomSeamV },
        { u: frontSpan[1], v: bottomOuterV },
        { u: frontSpan[0], v: bottomOuterV },
      ],
      [
        { u: planarMiter ? leftSeamU : frontSpan[0] - pad * 3, v: bottomSeamV - 0.004 },
        { u: planarMiter ? rightSeamU : frontSpan[1] + pad * 3, v: bottomSeamV - 0.004 },
        { u: planarMiter ? 1 : frontSpan[1] + pad * 5, v: 1 },
        { u: planarMiter ? 0 : frontSpan[0] - pad * 5, v: 1 },
      ],
      { u: (frontSpan[0] + frontSpan[1]) / 2, v: (bottomSeamV + bottomOuterV) / 2 }
    ),
    back_valance: buildPanelSpec(
      'back_valance',
      'Back Valance',
      'Back Val.',
      'valance',
      180,
      [
        { u: backSpan[0], v: topOuterV },
        { u: backSpan[1], v: topOuterV },
        { u: backSpan[1], v: topSeamV },
        { u: backSpan[0], v: topSeamV },
      ],
      [
        { u: planarMiter ? 0 : backSpan[0] - pad * 5, v: 0 },
        { u: planarMiter ? 1 : backSpan[1] + pad * 5, v: 0 },
        { u: planarMiter ? rightSeamU : backSpan[1] + pad * 3, v: topSeamV + 0.004 },
        { u: planarMiter ? leftSeamU : backSpan[0] - pad * 3, v: topSeamV + 0.004 },
      ],
      { u: (backSpan[0] + backSpan[1]) / 2, v: (topOuterV + topSeamV) / 2 }
    ),
    right_valance: buildPanelSpec(
      'right_valance',
      'Right Valance',
      'Right Val.',
      'valance',
      -90,
      [
        { u: rightSeamU, v: rightSpan[0] },
        { u: rightOuterU, v: rightSpan[0] },
        { u: rightOuterU, v: rightSpan[1] },
        { u: rightSeamU, v: rightSpan[1] },
      ],
      [
        { u: rightSeamU - 0.004, v: planarMiter ? topSeamV : rightSpan[0] - pad * 3 },
        { u: 1, v: planarMiter ? 0 : rightSpan[0] - pad * 5 },
        { u: 1, v: planarMiter ? 1 : rightSpan[1] + pad * 5 },
        { u: rightSeamU - 0.004, v: planarMiter ? bottomSeamV : rightSpan[1] + pad * 3 },
      ],
      { u: (rightSeamU + rightOuterU) / 2, v: (rightSpan[0] + rightSpan[1]) / 2 }
    ),
    left_valance: buildPanelSpec(
      'left_valance',
      'Left Valance',
      'Left Val.',
      'valance',
      90,
      [
        { u: leftOuterU, v: leftSpan[0] },
        { u: leftSeamU, v: leftSpan[0] },
        { u: leftSeamU, v: leftSpan[1] },
        { u: leftOuterU, v: leftSpan[1] },
      ],
      [
        { u: 0, v: planarMiter ? 0 : leftSpan[0] - pad * 5 },
        { u: leftSeamU + 0.004, v: planarMiter ? topSeamV : leftSpan[0] - pad * 3 },
        { u: leftSeamU + 0.004, v: planarMiter ? bottomSeamV : leftSpan[1] + pad * 3 },
        { u: 0, v: planarMiter ? 1 : leftSpan[1] + pad * 5 },
      ],
      { u: (leftOuterU + leftSeamU) / 2, v: (leftSpan[0] + leftSpan[1]) / 2 }
    ),
    center_cap: buildPanelSpec(
      'center_cap',
      'Center Cap',
      'Cap',
      'cap',
      0,
      [
        { u: cx - 0.025, v: cy - 0.025 },
        { u: cx + 0.025, v: cy - 0.025 },
        { u: cx + 0.025, v: cy + 0.025 },
        { u: cx - 0.025, v: cy + 0.025 },
      ],
      [
        { u: cx - 0.032, v: cy - 0.032 },
        { u: cx + 0.032, v: cy - 0.032 },
        { u: cx + 0.032, v: cy + 0.032 },
        { u: cx - 0.032, v: cy + 0.032 },
      ],
      { u: cx, v: cy }
    ),
  };
}

/** Calibrated directly from glb/Tent_5_5.glb TEXCOORD_0 geometry */
export const TENT_5_5_UV_MAP = createCalibratedPanels({
  cx: 0.5,
  cy: 0.5,
  frontSpan: [0.26, 0.742],
  backSpan: [0.26, 0.742],
  leftSpan: [0.26, 0.74],
  rightSpan: [0.254, 0.734],
  topSeamV: 0.148,
  bottomSeamV: 0.858,
  leftSeamU: 0.132,
  rightSeamU: 0.852,
  topOuterV: 0.034,
  bottomOuterV: 0.968,
  leftOuterU: 0.022,
  rightOuterU: 0.963,
  planarMiter: false,
});

/** Calibrated directly from glb/Tent 6.5_6.5.glb TEXCOORD_0 geometry */
export const TENT_6_5_UV_MAP = createCalibratedPanels({
  cx: 0.5,
  cy: 0.5,
  frontSpan: [0.27, 0.726],
  backSpan: [0.268, 0.724],
  leftSpan: [0.275, 0.73],
  rightSpan: [0.274, 0.728],
  topSeamV: 0.134,
  bottomSeamV: 0.87,
  leftSeamU: 0.132,
  rightSeamU: 0.872,
  topOuterV: 0.008,
  bottomOuterV: 0.994,
  leftOuterU: 0.007,
  rightOuterU: 0.994,
  planarMiter: false,
});

/** Calibrated directly from glb/Tent_8_8.glb TEXCOORD_0 geometry (continuous planar mitered unwrap) */
export const TENT_8_8_UV_MAP = createCalibratedPanels({
  cx: 0.5,
  cy: 0.5,
  frontSpan: [0.214, 0.782],
  backSpan: [0.218, 0.788],
  leftSpan: [0.228, 0.796],
  rightSpan: [0.23, 0.796],
  topSeamV: 0.122,
  bottomSeamV: 0.882,
  leftSeamU: 0.114,
  rightSeamU: 0.878,
  topOuterV: 0.032,
  bottomOuterV: 0.974,
  leftOuterU: 0.015,
  rightOuterU: 0.972,
  planarMiter: true,
});
