import type { PanelColorTarget, PanelId } from '@/types/product';

export const ALL_PANEL_IDS: readonly PanelId[] = [
  'front_peak',
  'back_peak',
  'left_peak',
  'right_peak',
  'front_valance',
  'back_valance',
  'left_valance',
  'right_valance',
  'center_cap',
] as const;

export const CUSTOMIZABLE_PANEL_IDS: readonly Exclude<PanelId, 'center_cap'>[] = [
  'front_peak',
  'back_peak',
  'left_peak',
  'right_peak',
  'front_valance',
  'back_valance',
  'left_valance',
  'right_valance',
] as const;

export const PEAK_PANEL_IDS: readonly Exclude<PanelId, 'center_cap'>[] = [
  'front_peak',
  'back_peak',
  'left_peak',
  'right_peak',
] as const;

export const VALANCE_PANEL_IDS: readonly Exclude<PanelId, 'center_cap'>[] = [
  'front_valance',
  'back_valance',
  'left_valance',
  'right_valance',
] as const;

export const DEFAULT_CANOPY_COLOR = '#f1b241';

export const PANEL_TARGET_OPTIONS: readonly {
  readonly id: PanelColorTarget;
  readonly label: string;
}[] = [
  { id: 'all_parts', label: 'All Parts (Entire Canopy)' },
  { id: 'all_valances', label: 'Valance (All 4 Sides)' },
  { id: 'all_peaks', label: 'Peaks (All 4 Sides)' },
  { id: 'front_peak', label: 'Front Peak' },
  { id: 'back_peak', label: 'Back Peak' },
  { id: 'left_peak', label: 'Left Peak' },
  { id: 'right_peak', label: 'Right Peak' },
  { id: 'front_valance', label: 'Front Valance' },
  { id: 'back_valance', label: 'Back Valance' },
  { id: 'left_valance', label: 'Left Valance' },
  { id: 'right_valance', label: 'Right Valance' },
] as const;

export const PANEL_DISPLAY_LABELS: Record<PanelId, string> = {
  front_peak: 'Front Peak',
  back_peak: 'Back Peak',
  left_peak: 'Left Peak',
  right_peak: 'Right Peak',
  front_valance: 'Front Valance',
  back_valance: 'Back Valance',
  left_valance: 'Left Valance',
  right_valance: 'Right Valance',
  center_cap: 'Center Cap',
};

export function resolvePanelsForTarget(target: PanelColorTarget): readonly PanelId[] {
  switch (target) {
    case 'all_parts':
      return ALL_PANEL_IDS;
    case 'all_valances':
      return VALANCE_PANEL_IDS;
    case 'all_peaks':
      return [...PEAK_PANEL_IDS, 'center_cap'];
    default:
      return [target];
  }
}

export function createDefaultPanelColors(color: string = DEFAULT_CANOPY_COLOR): Record<PanelId, string> {
  return {
    front_peak: color,
    back_peak: color,
    left_peak: color,
    right_peak: color,
    front_valance: color,
    back_valance: color,
    left_valance: color,
    right_valance: color,
    center_cap: color,
  };
}
