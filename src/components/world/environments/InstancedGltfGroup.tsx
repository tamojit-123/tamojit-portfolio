'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { disposeGltfParts, extractGltfParts } from './natureGltf';

export interface InstanceTransform {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  rotY: number;
}

interface InstancedGltfGroupProps {
  url: string;
  items: InstanceTransform[];
  castShadow?: boolean;
  receiveShadow?: boolean;
  emissive?: string;
  emissiveIntensity?: number;
}

export default function InstancedGltfGroup({
  url,
  items,
  castShadow = true,
  receiveShadow = true,
  emissive,
  emissiveIntensity = 0,
}: InstancedGltfGroupProps) {
  const { scene } = useGLTF(url);
  const meshRefs = useRef<Array<THREE.InstancedMesh | null>>([]);

  const parts = useMemo(() => {
    const extracted = extractGltfParts(scene);
    if (emissive) {
      for (const p of extracted) {
        if (p.material instanceof THREE.MeshStandardMaterial) {
          p.material.emissive.set(emissive);
          p.material.emissiveIntensity = emissiveIntensity;
        }
      }
    }
    return extracted;
  }, [scene, emissive, emissiveIntensity]);

  useEffect(() => {
    return () => {
      disposeGltfParts(parts);
    };
  }, [parts]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    for (let i = 0; i < items.length; i++) {
      const t = items[i];
      dummy.position.set(t.x, t.y, t.z);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.set(t.sx, t.sy, t.sz);
      dummy.updateMatrix();
      for (const mesh of meshRefs.current) {
        mesh?.setMatrixAt(i, dummy.matrix);
      }
    }
    for (const mesh of meshRefs.current) {
      if (mesh) {
        mesh.instanceMatrix.needsUpdate = true;
        mesh.computeBoundingSphere();
      }
    }
  }, [items, parts]);

  if (items.length === 0) return null;

  return (
    <group>
      {parts.map((part, idx) => (
        <instancedMesh
          key={`${url}-${idx}`}
          ref={(el) => {
            meshRefs.current[idx] = el;
          }}
          args={[part.geometry, part.material, items.length]}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
          frustumCulled={false}
        />
      ))}
    </group>
  );
}
