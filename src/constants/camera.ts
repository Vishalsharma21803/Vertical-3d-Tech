import type { CameraPresetId } from '@/types/product';

export interface CameraPresetConfig {
  readonly id: CameraPresetId;
  readonly label: string;
  /** Direction vector scaled by variant.cameraDistance */
  readonly direction: readonly [number, number, number];
  /** Target Y offset fraction of tent height */
  readonly targetYRatio: number;
}

export const CAMERA_PRESETS: readonly CameraPresetConfig[] = [
  { id: 'orbit', label: 'Orbit', direction: [0.78, 0.42, 0.85], targetYRatio: 0.48 },
  { id: 'front', label: 'Front', direction: [0, 0.28, 1.15], targetYRatio: 0.52 },
  { id: 'back', label: 'Back', direction: [0, 0.28, -1.15], targetYRatio: 0.52 },
  { id: 'left', label: 'Left', direction: [-1.15, 0.28, 0], targetYRatio: 0.52 },
  { id: 'right', label: 'Right', direction: [1.15, 0.28, 0], targetYRatio: 0.52 },
  { id: 'top', label: 'Top', direction: [0, 1.35, 0.08], targetYRatio: 0.55 },
] as const;

export function getCameraPreset(id: CameraPresetId): CameraPresetConfig {
  return CAMERA_PRESETS.find((p) => p.id === id) ?? CAMERA_PRESETS[0]!;
}
