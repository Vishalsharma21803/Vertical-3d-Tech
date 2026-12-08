import * as THREE from 'three';
import type { ProductVariantSpec } from '@/types/product';

export type MultiAngle3DSnapshots = {
  readonly front: string;
  readonly back: string;
  readonly left: string;
  readonly right: string;
};

type CaptureHandler = (variant: ProductVariantSpec) => MultiAngle3DSnapshots | null;

let activeCaptureHandler: CaptureHandler | null = null;

export function registerViewportCaptureHandler(handler: CaptureHandler): () => void {
  activeCaptureHandler = handler;
  return () => {
    if (activeCaptureHandler === handler) {
      activeCaptureHandler = null;
    }
  };
}

/**
 * Captures 4 clean cardinal views (Front, Back, Left, Right) using an auxiliary PerspectiveCamera
 * so the user's active OrbitControls pose is never disturbed.
 */
export function captureFourAnglesFromRenderer(
  gl: THREE.WebGLRenderer,
  scene: THREE.Scene,
  variant: ProductVariantSpec
): MultiAngle3DSnapshots {
  const prevSize = new THREE.Vector2();
  gl.getSize(prevSize);
  const prevPixelRatio = gl.getPixelRatio();

  const captureSize = 640;
  const captureCam = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  // Generous framing distance (~1.36x) so the tent & legs sit centered with clean margins (never touching edges)
  const d = variant.cameraDistance * 1.36;
  const targetY = variant.footprint.peakTopY * 0.49;
  const target = new THREE.Vector3(0, targetY, 0);

  const poses: Record<keyof MultiAngle3DSnapshots, [number, number, number]> = {
    front: [0, targetY + d * 0.28, d],
    back: [0, targetY + d * 0.28, -d],
    left: [-d, targetY + d * 0.28, 0],
    right: [d, targetY + d * 0.28, 0],
  };

  const results: Partial<Record<keyof MultiAngle3DSnapshots, string>> = {};

  try {
    gl.setPixelRatio(1);
    gl.setSize(captureSize, captureSize, false);

    for (const key of ['front', 'back', 'left', 'right'] as const) {
      const [px, py, pz] = poses[key];
      captureCam.position.set(px, py, pz);
      captureCam.lookAt(target);
      captureCam.updateProjectionMatrix();
      gl.render(scene, captureCam);
      results[key] = gl.domElement.toDataURL('image/png');
    }
  } finally {
    gl.setPixelRatio(prevPixelRatio);
    gl.setSize(prevSize.x, prevSize.y, false);
  }

  return {
    front: results.front ?? '',
    back: results.back ?? '',
    left: results.left ?? '',
    right: results.right ?? '',
  };
}

export function request3DMultiAngleCapture(
  variant: ProductVariantSpec
): MultiAngle3DSnapshots {
  const captured = activeCaptureHandler?.(variant);
  if (captured && captured.front) {
    return captured;
  }

  // Graceful fallback canvas if WebGL context is unavailable
  const fallbackCanvas = document.createElement('canvas');
  fallbackCanvas.width = 480;
  fallbackCanvas.height = 480;
  const ctx = fallbackCanvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f4f4f5';
    ctx.fillRect(0, 0, 480, 480);
    ctx.fillStyle = '#52525b';
    ctx.font = '600 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('3D Preview Unavailable', 240, 240);
  }
  const url = fallbackCanvas.toDataURL('image/png');
  return { front: url, back: url, left: url, right: url };
}
