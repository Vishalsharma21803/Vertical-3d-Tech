import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { getCameraPreset } from '@/constants/camera';
import type { CameraPresetId, ProductVariantSpec } from '@/types/product';

export interface CameraRigProps {
  readonly preset: CameraPresetId;
  readonly variant: ProductVariantSpec;
  readonly enablePan?: boolean;
  readonly autoRotate?: boolean;
}

export function CameraRig({
  preset,
  variant,
  enablePan = true,
  autoRotate = false,
}: CameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();

  const desiredPosRef = useRef<THREE.Vector3 | null>(null);
  const desiredTargetRef = useRef<THREE.Vector3 | null>(null);

  useEffect(() => {
    const config = getCameraPreset(preset);
    const d = variant.cameraDistance;
    const [dx, dy, dz] = config.direction;
    const targetY = variant.footprint.peakTopY * config.targetYRatio;

    desiredPosRef.current = new THREE.Vector3(dx * d, targetY + dy * d, dz * d);
    desiredTargetRef.current = new THREE.Vector3(0, targetY, 0);
  }, [preset, variant.cameraDistance, variant.footprint.peakTopY]);

  useFrame((_, delta) => {
    if (!desiredPosRef.current || !desiredTargetRef.current) return;
    const alpha = Math.min(1, delta * 7);
    camera.position.lerp(desiredPosRef.current, alpha);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(desiredTargetRef.current, alpha);
      controlsRef.current.update();
    }
    if (camera.position.distanceTo(desiredPosRef.current) < 0.02) {
      camera.position.copy(desiredPosRef.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(desiredTargetRef.current);
        controlsRef.current.update();
      }
      desiredPosRef.current = null;
      desiredTargetRef.current = null;
    }
  });

  // Stop programmatic transition immediately if user drags the camera
  const handleStart = (): void => {
    desiredPosRef.current = null;
    desiredTargetRef.current = null;
  };

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      enablePan={enablePan}
      autoRotate={autoRotate}
      autoRotateSpeed={0.9}
      minDistance={variant.cameraDistance * 0.45}
      maxDistance={variant.cameraDistance * 2.4}
      maxPolarAngle={Math.PI * 0.495}
      onStart={handleStart}
    />
  );
}
