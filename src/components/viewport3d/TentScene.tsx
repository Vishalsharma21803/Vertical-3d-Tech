import { useEffect, useMemo } from 'react';
import { useThree, type ThreeEvent } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { preloadImage, renderCanopyAtlas } from '@/engine/atlasRenderer';
import {
  captureFourAnglesFromRenderer,
  registerViewportCaptureHandler,
} from '@/engine/snapshotCapture';
import { getDefaultProduct, getProductById, getProductVariant } from '@/products/registry';
import { useConfiguratorStore } from '@/store/configuratorStore';
import type { CanvasLayer, PanelColorMap } from '@/types/configuration';
import type {
  FrameOptionId,
  HalfWallOptionId,
  PanelId,
  SideWallOptionId,
  TentSizeId,
} from '@/types/product';
import { hitTestPanelByUV } from '@/utils/uvGeometry';

export interface TentSceneOverrides {
  readonly productId?: string;
  readonly size: TentSizeId;
  readonly frame: FrameOptionId;
  readonly sideWalls: SideWallOptionId;
  readonly halfWalls: HalfWallOptionId;
  readonly panelColors: PanelColorMap;
  readonly layers: readonly CanvasLayer[];
  readonly uvDebugMode?: boolean;
}

export interface TentSceneProps {
  readonly interactive?: boolean;
  readonly registerCapture?: boolean;
  readonly textureResolution?: number;
  readonly overrides?: TentSceneOverrides;
  readonly onModelReady?: () => void;
  readonly onPanelClick?: (panelId: Exclude<PanelId, 'center_cap'>) => void;
}

/**
 * Renders the active GLB tent model, syncs the live 2D CanvasTexture onto fabric_Mat
 * (preserving baked Normal & Roughness maps), handles optional procedural 3D walls & frame options,
 * and supports raycast click-to-select panel interaction.
 */
export function TentScene({
  interactive = true,
  registerCapture = false,
  textureResolution = 1024,
  overrides,
  onModelReady,
  onPanelClick,
}: TentSceneProps) {
  const storeProductId = useConfiguratorStore((s) => s.productId);
  const storeSize = useConfiguratorStore((s) => s.size);
  const storeFrame = useConfiguratorStore((s) => s.frame);
  const storeSideWalls = useConfiguratorStore((s) => s.sideWalls);
  const storeHalfWalls = useConfiguratorStore((s) => s.halfWalls);
  const storePanelColors = useConfiguratorStore((s) => s.panelColors);
  const storeLayers = useConfiguratorStore((s) => s.layers);
  const storeUvDebugMode = useConfiguratorStore((s) => s.uvDebugMode);

  const productId = overrides?.productId ?? storeProductId;
  const size = overrides?.size ?? storeSize;
  const frame = overrides?.frame ?? storeFrame;
  const sideWalls = overrides?.sideWalls ?? storeSideWalls;
  const halfWalls = overrides?.halfWalls ?? storeHalfWalls;
  const panelColors = overrides?.panelColors ?? storePanelColors;
  const layers = overrides?.layers ?? storeLayers;
  const uvDebugMode = overrides?.uvDebugMode ?? storeUvDebugMode;

  const product = getProductById(productId) ?? getDefaultProduct();
  const variant = getProductVariant(product, size);
  const gltf = useGLTF(variant.modelUrl);
  const { gl, scene: threeScene } = useThree();

  // Notify parent viewport as soon as the GLB resolves from Suspense
  useEffect(() => {
    onModelReady?.();
  }, [gltf.scene, variant.modelUrl, onModelReady]);

  // StrictMode-safe Canvas + CanvasTexture lifecycle keyed by textureResolution
  const { atlasCanvas, canvasTexture } = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = textureResolution;
    canvas.height = textureResolution;
    const texture = new THREE.CanvasTexture(canvas);
    texture.flipY = false; // glTF UV convention
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    texture.needsUpdate = true;
    return { atlasCanvas: canvas, canvasTexture: texture };
  }, [textureResolution, gl]);

  // Dispose GPU texture only when recreated or truly unmounted
  useEffect(() => {
    return () => {
      canvasTexture.dispose();
    };
  }, [canvasTexture]);

  // Clone GLTF scene & bind our live CanvasTexture onto fabric_Mat while keeping Normal & Roughness maps
  const clonedScene = useMemo(() => {
    const clone = gltf.scene.clone(true);

    clone.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      obj.castShadow = true;
      obj.receiveShadow = true;

      const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
      const nextMats = materials.map((mat) => {
        if (!(mat instanceof THREE.MeshStandardMaterial)) return mat;
        const clonedMat = mat.clone();
        if (clonedMat.name === variant.fabricMaterialName) {
          clonedMat.map = canvasTexture;
          clonedMat.color.set('#ffffff');
          clonedMat.roughness = 0.78;
          clonedMat.metalness = 0.02;
          clonedMat.side = THREE.DoubleSide;
          clonedMat.needsUpdate = true;
        } else if (clonedMat.name === variant.innerFabricMaterialName) {
          clonedMat.color.set('#f4f4f5');
          clonedMat.roughness = 0.9;
          clonedMat.metalness = 0;
          clonedMat.side = THREE.DoubleSide;
        } else if (clonedMat.name === variant.metalMaterialName) {
          clonedMat.metalness = 0.68;
          clonedMat.roughness = 0.34;
        }
        return clonedMat;
      });

      obj.material = Array.isArray(obj.material) ? nextMats : nextMats[0]!;
    });

    return clone;
  }, [
    gltf.scene,
    canvasTexture,
    variant.fabricMaterialName,
    variant.innerFabricMaterialName,
    variant.metalMaterialName,
  ]);

  // Clean up cloned materials when switching tent sizes or unmounting
  useEffect(() => {
    return () => {
      clonedScene.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m instanceof THREE.Material) m.dispose();
        }
      });
    };
  }, [clonedScene]);

  // Toggle frame visibility for Canopy Only mode
  useEffect(() => {
    const showFrame = frame !== 'canopy_only';
    clonedScene.traverse((obj) => {
      const lower = obj.name.toLowerCase();
      if (lower.includes('leg') || lower.includes('mechanism')) {
        obj.visible = showFrame;
      }
    });
  }, [clonedScene, frame]);

  // Re-render live 2D atlas -> 3D CanvasTexture whenever design state or variant changes
  useEffect(() => {
    let cancelled = false;
    const repaint = (): void => {
      if (cancelled) return;
      renderCanopyAtlas(atlasCanvas, {
        variant,
        panelColors,
        layers,
        uvDebugMode,
        includeStudioGuides: false,
      });
      canvasTexture.needsUpdate = true;
    };

    const rafId = requestAnimationFrame(repaint);

    const imageLayers = layers.filter((l) => l.type === 'image');
    if (imageLayers.length > 0) {
      Promise.all(imageLayers.map((l) => preloadImage(l.src))).then(() => {
        if (!cancelled) repaint();
      });
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [atlasCanvas, canvasTexture, variant, panelColors, layers, uvDebugMode]);

  // Register multi-angle capture handler for PDF & Shopify Save & Exit
  useEffect(() => {
    if (!registerCapture) return;
    return registerViewportCaptureHandler((targetVariant) =>
      captureFourAnglesFromRenderer(gl, threeScene, targetVariant)
    );
  }, [registerCapture, gl, threeScene]);

  const handlePointerClick = (event: ThreeEvent<MouseEvent>): void => {
    if (!interactive || !onPanelClick || !event.uv) return;
    const hitObj = event.object;
    if (!(hitObj instanceof THREE.Mesh)) return;
    const mat = Array.isArray(hitObj.material) ? hitObj.material[0] : hitObj.material;
    if (mat?.name !== variant.fabricMaterialName) return;

    event.stopPropagation();
    const panelId = hitTestPanelByUV(event.uv.x, event.uv.y, variant.panels);
    if (panelId) {
      onPanelClick(panelId);
    }
  };

  // Procedural wall dimensions aligned cleanly to each GLB's exact leg footprint
  const { halfWidth, valanceBottomY, legBottomY } = variant.footprint;
  const wallSpan = halfWidth * 1.96;
  const fullWallHeight = Math.max(0.5, valanceBottomY - legBottomY);
  const fullWallCenterY = legBottomY + fullWallHeight / 2;
  const halfWallHeight = fullWallHeight * 0.48;
  const halfWallCenterY = legBottomY + halfWallHeight / 2;
  const showBackWall = sideWalls !== 'none';
  const showLeftRightFullWalls = sideWalls === '3_single' || sideWalls === '3_double';
  const showHalfWalls =
    !showLeftRightFullWalls &&
    (halfWalls === 'set2_single' || halfWalls === 'set2_double');
  const isDoubleSidedSideWalls = sideWalls === '1_double' || sideWalls === '3_double';
  const isDoubleSidedHalfWalls = halfWalls === 'set2_double';
  const railThickness = 0.022;

  return (
    <group>
      <primitive object={clonedScene} onClick={handlePointerClick} />

      {/* Light-Up LED Frame Accent Strips + Canopy Underglow */}
      {frame === 'light_up_frame' ? (
        <group position={[0, valanceBottomY + 0.03, 0]}>
          <pointLight color="#fff4cc" intensity={3.2} distance={5.5} decay={2} />
          {[
            [0, 0, halfWidth * 0.94, wallSpan, 0.03, 0.03],
            [0, 0, -halfWidth * 0.94, wallSpan, 0.03, 0.03],
            [halfWidth * 0.94, 0, 0, 0.03, 0.03, wallSpan],
            [-halfWidth * 0.94, 0, 0, 0.03, 0.03, wallSpan],
          ].map(([x, y, z, w, h, d], idx) => (
            <mesh key={idx} position={[x!, y!, z!]}>
              <boxGeometry args={[w!, h!, d!]} />
              <meshStandardMaterial
                color="#fffbeb"
                emissive="#fde047"
                emissiveIntensity={3.2}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
      ) : null}

      {/* Optional Procedural Back Wall (Single-Sided: white exterior / branded interior; Double-Sided: branded both sides) */}
      {showBackWall ? (
        <group position={[0, fullWallCenterY, -halfWidth * 0.985]}>
          {/* Interior facing (+Z) */}
          <mesh castShadow receiveShadow>
            <planeGeometry args={[wallSpan, fullWallHeight]} />
            <meshStandardMaterial
              color={panelColors.back_valance}
              roughness={0.82}
              metalness={0.02}
              side={THREE.FrontSide}
            />
          </mesh>
          {/* Exterior facing (-Z) */}
          <mesh rotation={[0, Math.PI, 0]} position={[0, 0, -0.004]} castShadow receiveShadow>
            <planeGeometry args={[wallSpan, fullWallHeight]} />
            <meshStandardMaterial
              color={isDoubleSidedSideWalls ? panelColors.back_peak : '#f4f4f5'}
              roughness={0.86}
              metalness={0.01}
              side={THREE.FrontSide}
            />
          </mesh>
        </group>
      ) : null}

      {/* Optional Procedural Left & Right Full Side Walls */}
      {showLeftRightFullWalls ? (
        <>
          <group position={[-halfWidth * 0.985, fullWallCenterY, 0]} rotation={[0, Math.PI / 2, 0]}>
            <mesh castShadow receiveShadow>
              <planeGeometry args={[wallSpan, fullWallHeight]} />
              <meshStandardMaterial
                color={panelColors.left_valance}
                roughness={0.82}
                metalness={0.02}
                side={THREE.FrontSide}
              />
            </mesh>
            <mesh rotation={[0, Math.PI, 0]} position={[0, 0, -0.004]} castShadow receiveShadow>
              <planeGeometry args={[wallSpan, fullWallHeight]} />
              <meshStandardMaterial
                color={isDoubleSidedSideWalls ? panelColors.left_peak : '#f4f4f5'}
                roughness={0.86}
                metalness={0.01}
                side={THREE.FrontSide}
              />
            </mesh>
          </group>
          <group position={[halfWidth * 0.985, fullWallCenterY, 0]} rotation={[0, -Math.PI / 2, 0]}>
            <mesh castShadow receiveShadow>
              <planeGeometry args={[wallSpan, fullWallHeight]} />
              <meshStandardMaterial
                color={panelColors.right_valance}
                roughness={0.82}
                metalness={0.02}
                side={THREE.FrontSide}
              />
            </mesh>
            <mesh rotation={[0, Math.PI, 0]} position={[0, 0, -0.004]} castShadow receiveShadow>
              <planeGeometry args={[wallSpan, fullWallHeight]} />
              <meshStandardMaterial
                color={isDoubleSidedSideWalls ? panelColors.right_peak : '#f4f4f5'}
                roughness={0.86}
                metalness={0.01}
                side={THREE.FrontSide}
              />
            </mesh>
          </group>
        </>
      ) : null}

      {/* Optional Procedural Half Walls (Set of 2) with aluminum horizontal support rails */}
      {showHalfWalls ? (
        <>
          <group position={[-halfWidth * 0.985, halfWallCenterY, 0]} rotation={[0, Math.PI / 2, 0]}>
            <mesh position={[0, halfWallHeight / 2 + railThickness / 2, 0]} castShadow>
              <boxGeometry args={[wallSpan, railThickness, railThickness]} />
              <meshStandardMaterial color="#d4d4d8" metalness={0.72} roughness={0.32} />
            </mesh>
            <mesh castShadow receiveShadow>
              <planeGeometry args={[wallSpan, halfWallHeight]} />
              <meshStandardMaterial
                color={panelColors.left_valance}
                roughness={0.82}
                metalness={0.02}
                side={THREE.FrontSide}
              />
            </mesh>
            <mesh rotation={[0, Math.PI, 0]} position={[0, 0, -0.004]} castShadow receiveShadow>
              <planeGeometry args={[wallSpan, halfWallHeight]} />
              <meshStandardMaterial
                color={isDoubleSidedHalfWalls ? panelColors.left_peak : '#f4f4f5'}
                roughness={0.86}
                metalness={0.01}
                side={THREE.FrontSide}
              />
            </mesh>
          </group>
          <group position={[halfWidth * 0.985, halfWallCenterY, 0]} rotation={[0, -Math.PI / 2, 0]}>
            <mesh position={[0, halfWallHeight / 2 + railThickness / 2, 0]} castShadow>
              <boxGeometry args={[wallSpan, railThickness, railThickness]} />
              <meshStandardMaterial color="#d4d4d8" metalness={0.72} roughness={0.32} />
            </mesh>
            <mesh castShadow receiveShadow>
              <planeGeometry args={[wallSpan, halfWallHeight]} />
              <meshStandardMaterial
                color={panelColors.right_valance}
                roughness={0.82}
                metalness={0.02}
                side={THREE.FrontSide}
              />
            </mesh>
            <mesh rotation={[0, Math.PI, 0]} position={[0, 0, -0.004]} castShadow receiveShadow>
              <planeGeometry args={[wallSpan, halfWallHeight]} />
              <meshStandardMaterial
                color={isDoubleSidedHalfWalls ? panelColors.right_peak : '#f4f4f5'}
                roughness={0.86}
                metalness={0.01}
                side={THREE.FrontSide}
              />
            </mesh>
          </group>
        </>
      ) : null}
    </group>
  );
}
