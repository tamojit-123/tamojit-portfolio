'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { deterministicRange } from '@/lib/deterministic';
import { getDistanceToRoad, getTerrainHeight, WORLD_HALF_SIZE } from '../terrainHeight';
import { BOWLING_CENTER, CAMP_CENTER, LAKE_CENTER, WATERFALL_POS } from '../worldObstacles';
import { isNearAnyZone } from '../worldZones';
import InstancedGltfGroup, { type InstanceTransform } from './InstancedGltfGroup';
import { NATURE_MODEL_PATHS } from './natureGltf';

const GRASS_COUNT = 380;
const FLOWER_COUNT = 160;

function generateFoliage(count: number, seedOffset: number, minScale: number, maxScale: number): InstanceTransform[] {
  const items: InstanceTransform[] = [];
  let seed = seedOffset;
  while (items.length < count && seed < seedOffset + 7000) {
    seed += 1;
    const x = deterministicRange(seed * 3 + 1, -WORLD_HALF_SIZE + 14, WORLD_HALF_SIZE - 14);
    const z = deterministicRange(seed * 3 + 2, -WORLD_HALF_SIZE + 14, WORLD_HALF_SIZE - 14);
    if (Math.hypot(x, z) < 9) continue;
    if (isNearAnyZone(x, z, 7)) continue;
    if (getDistanceToRoad(x, z) < 5.2) continue;
    if (Math.hypot(x - CAMP_CENTER.x, z - CAMP_CENTER.z) < CAMP_CENTER.radius - 2) continue;
    if (Math.hypot(x - LAKE_CENTER.x, z - LAKE_CENTER.z) < LAKE_CENTER.radius + 1) continue;
    if (Math.hypot(x - WATERFALL_POS.x, z - WATERFALL_POS.z) < WATERFALL_POS.radius + 1) continue;
    if (Math.hypot(x - BOWLING_CENTER.x, z - BOWLING_CENTER.z) < BOWLING_CENTER.radius) continue;

    const y = getTerrainHeight(x, z);
    if (y < -0.6 || y > 6.2) continue;
    const s = deterministicRange(seed * 3 + 3, minScale, maxScale);
    items.push({
      x,
      y: y - 0.05,
      z,
      sx: s,
      sy: s * deterministicRange(seed * 3 + 4, 0.95, 1.4),
      sz: s,
      rotY: deterministicRange(seed * 3 + 5, 0, Math.PI * 2),
    });
  }
  return items;
}

export default function NatureFoliage({ visible }: { visible: boolean }) {
  const swayRef = useRef<THREE.Group>(null);

  // Kenney grass/flower GLBs are ~0.19-0.25 raw units tall, so scale 3.5-6.5x for lush meadows
  const grassItems = useMemo(() => generateFoliage(GRASS_COUNT, 2000, 3.6, 6.2), []);
  const flowerItems = useMemo(() => generateFoliage(FLOWER_COUNT, 5200, 3.2, 5.4), []);

  useFrame((state) => {
    if (!visible || !swayRef.current) return;
    swayRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.95) * 0.008;
  });

  return (
    <group visible={visible} ref={swayRef}>
      <InstancedGltfGroup
        url={NATURE_MODEL_PATHS.grassLarge}
        items={grassItems}
        castShadow={false}
        receiveShadow
      />
      <InstancedGltfGroup
        url={NATURE_MODEL_PATHS.flowerYellow}
        items={flowerItems}
        castShadow={false}
        receiveShadow
      />
    </group>
  );
}
