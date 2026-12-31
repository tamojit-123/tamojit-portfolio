'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { deterministicRange } from '@/lib/deterministic';
import { getTerrainHeight } from '../terrainHeight';
import { FALLS_DECK_CENTER, LAKE_CENTER, WATERFALL_POS } from '../worldObstacles';
import {
  createFernTexture,
  createLeafClusterTexture,
  createVineTexture,
} from './alphaFoliageTextures';

export interface WorldLeafAnchor {
  x: number;
  y: number;
  z: number;
  scale: number;
}

interface FallsFoliageProps {
  visible: boolean;
  leafAnchors: WorldLeafAnchor[];
}

const FERN_SPOTS: Array<[number, number, number]> = [
  [FALLS_DECK_CENTER.x - 4.8, FALLS_DECK_CENTER.z - 4.6, 1.1],
  [FALLS_DECK_CENTER.x - 4.6, FALLS_DECK_CENTER.z + 4.8, 1.2],
  [FALLS_DECK_CENTER.x - 6.8, FALLS_DECK_CENTER.z + 3.4, 1.0],
  [FALLS_DECK_CENTER.x - 6.5, FALLS_DECK_CENTER.z - 3.6, 0.95],
  [FALLS_DECK_CENTER.x - 2.4, FALLS_DECK_CENTER.z + 5.8, 1.15],
  [FALLS_DECK_CENTER.x - 1.8, FALLS_DECK_CENTER.z - 5.9, 1.05],
  [WATERFALL_POS.x - 6.6, WATERFALL_POS.z + 1.8, 1.3],
  [WATERFALL_POS.x + 6.4, WATERFALL_POS.z + 1.6, 1.25],
];

const VINE_OFFSETS: Array<[number, number, number, number]> = [
  [-3.8, 6.2, 0.9, 1.2],
  [-2.6, 6.8, 1.1, 1.35],
  [2.5, 6.7, 1.0, 1.25],
  [3.9, 6.1, 0.85, 1.15],
  [-5.2, 4.9, 0.5, 0.95],
  [5.1, 4.8, 0.45, 1.0],
];

/**
 * Alpha-masked leaves, ferns, and hanging cliff vines for the Falls Deck hero scene.
 * Uses `alphaTest` (not alpha blending), `DoubleSide`, matching `customDepthMaterial`
 * shadow cut-outs, and gentle vertex wind sway.
 */
export default function FallsFoliage({ visible, leafAnchors }: FallsFoliageProps) {
  const leafMeshRef = useRef<THREE.InstancedMesh>(null);
  const fernMeshRef = useRef<THREE.InstancedMesh>(null);
  const vineMeshRef = useRef<THREE.InstancedMesh>(null);
  const windTimeRef = useRef({ value: 0 });

  const lakeY = useMemo(
    () => Math.max(-1.0, getTerrainHeight(LAKE_CENTER.x, LAKE_CENTER.z) + 0.35),
    []
  );

  const textures = useMemo(() => {
    return {
      leaf: createLeafClusterTexture(),
      fern: createFernTexture(),
      vine: createVineTexture(),
    };
  }, []);

  const materials = useMemo(() => {
    const applyWind = (shader: THREE.WebGLProgramParametersWithUniforms, amp: number, speed: number) => {
      shader.uniforms.uWindTime = windTimeRef.current;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <common>',
        `#include <common>\nuniform float uWindTime;`
      );
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float swayMask = clamp(uv.y, 0.0, 1.0);
        transformed.x += sin(uWindTime * ${speed.toFixed(2)} + transformed.y * 1.4 + float(gl_InstanceID) * 1.7) * ${(amp).toFixed(3)} * swayMask;`
      );
    };

    const leafMat = new THREE.MeshStandardMaterial({
      map: textures.leaf,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
      roughness: 0.85,
      metalness: 0,
    });
    leafMat.onBeforeCompile = (s) => applyWind(s, 0.09, 1.6);

    const fernMat = new THREE.MeshStandardMaterial({
      map: textures.fern,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
      roughness: 0.88,
      metalness: 0,
    });
    fernMat.onBeforeCompile = (s) => applyWind(s, 0.08, 1.8);

    const vineMat = new THREE.MeshStandardMaterial({
      map: textures.vine,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
      roughness: 0.88,
      metalness: 0,
    });
    vineMat.onBeforeCompile = (s) => applyWind(s, 0.12, 1.35);

    const leafDepth = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: textures.leaf,
      alphaTest: 0.5,
    });
    const fernDepth = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: textures.fern,
      alphaTest: 0.5,
    });
    const vineDepth = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: textures.vine,
      alphaTest: 0.45,
    });

    return { leafMat, fernMat, vineMat, leafDepth, fernDepth, vineDepth };
  }, [textures]);

  const geos = useMemo(() => {
    const leaf = new THREE.PlaneGeometry(1.55, 1.55);
    const fern = new THREE.PlaneGeometry(1.75, 1.85);
    fern.translate(0, 0.92, 0);
    const vine = new THREE.PlaneGeometry(1.35, 3.6);
    vine.translate(0, -1.8, 0);
    return { leaf, fern, vine };
  }, []);

  // Two crossed cards per leaf anchor for lush volume from every viewing angle
  const leafCount = Math.max(1, leafAnchors.length * 2);
  const fernCount = FERN_SPOTS.length * 3;
  const vineCount = VINE_OFFSETS.length;

  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (leafMeshRef.current) {
      let idx = 0;
      for (let i = 0; i < leafAnchors.length; i++) {
        const a = leafAnchors[i];
        const baseRotY = deterministicRange(i * 13 + 5, 0, Math.PI * 2);
        const tilt = deterministicRange(i * 17 + 9, -0.35, 0.35);
        for (let k = 0; k < 2; k++) {
          dummy.position.set(a.x, a.y + 0.15, a.z);
          dummy.rotation.set(tilt * (k === 0 ? 1 : -1), baseRotY + k * (Math.PI / 2), 0);
          dummy.scale.setScalar(a.scale);
          dummy.updateMatrix();
          leafMeshRef.current.setMatrixAt(idx++, dummy.matrix);
        }
      }
      leafMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    if (fernMeshRef.current) {
      let idx = 0;
      FERN_SPOTS.forEach(([fx, fz, scale], sIdx) => {
        const fy = getTerrainHeight(fx, fz) - 0.08;
        for (let k = 0; k < 3; k++) {
          dummy.position.set(fx, fy, fz);
          dummy.rotation.set(0.32, (k / 3) * Math.PI * 2 + sIdx * 0.4, 0);
          dummy.scale.setScalar(scale * (0.9 + k * 0.08));
          dummy.updateMatrix();
          fernMeshRef.current!.setMatrixAt(idx++, dummy.matrix);
        }
      });
      fernMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    if (vineMeshRef.current) {
      VINE_OFFSETS.forEach(([ox, oy, oz, scale], vIdx) => {
        dummy.position.set(WATERFALL_POS.x + ox, lakeY + oy, WATERFALL_POS.z + oz);
        dummy.rotation.set(0, deterministicRange(vIdx * 7 + 3, -0.25, 0.25), 0);
        dummy.scale.set(scale, scale, 1);
        dummy.updateMatrix();
        vineMeshRef.current!.setMatrixAt(vIdx, dummy.matrix);
      });
      vineMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [leafAnchors, lakeY]);

  useEffect(() => {
    return () => {
      textures.leaf?.dispose();
      textures.fern?.dispose();
      textures.vine?.dispose();
      materials.leafMat.dispose();
      materials.fernMat.dispose();
      materials.vineMat.dispose();
      materials.leafDepth.dispose();
      materials.fernDepth.dispose();
      materials.vineDepth.dispose();
      geos.leaf.dispose();
      geos.fern.dispose();
      geos.vine.dispose();
    };
  }, [textures, materials, geos]);

  useFrame((state) => {
    if (!visible) return;
    windTimeRef.current.value = state.clock.elapsedTime;
  });

  if (!visible) return null;

  return (
    <group name="falls-foliage">
      {leafAnchors.length > 0 && (
        <instancedMesh
          ref={leafMeshRef}
          args={[geos.leaf, materials.leafMat, leafCount]}
          customDepthMaterial={materials.leafDepth}
          castShadow
          receiveShadow
        />
      )}
      <instancedMesh
        ref={fernMeshRef}
        args={[geos.fern, materials.fernMat, fernCount]}
        customDepthMaterial={materials.fernDepth}
        castShadow
        receiveShadow
      />
      <instancedMesh
        ref={vineMeshRef}
        args={[geos.vine, materials.vineMat, vineCount]}
        customDepthMaterial={materials.vineDepth}
        castShadow
        receiveShadow
      />
    </group>
  );
}
