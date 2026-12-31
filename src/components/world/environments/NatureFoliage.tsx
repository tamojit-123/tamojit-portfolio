'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { deterministicRange } from '@/lib/deterministic';
import { useWorldStore } from '@/stores/useWorldStore';
import { getDistanceToRoad, getTerrainHeight, WORLD_HALF_SIZE } from '../terrainHeight';
import { BOWLING_CENTER, CAMP_CENTER, LAKE_CENTER, WATERFALL_POS } from '../worldObstacles';
import { isNearAnyZone } from '../worldZones';
import InstancedGltfGroup, { type InstanceTransform } from './InstancedGltfGroup';
import { NATURE_MODEL_PATHS } from './natureGltf';

const GRASS_COUNT = 380;
const FLOWER_COUNT = 160;
const ROADSIDE_GRASS_HIGH = 420;
const ROADSIDE_GRASS_MED = 260;
const ROADSIDE_GRASS_LOW = 110;

function generateRoadsideGrass(count: number, seedOffset: number): InstanceTransform[] {
  const items: InstanceTransform[] = [];
  let seed = seedOffset;
  while (items.length < count && seed < seedOffset + 18000) {
    seed += 1;
    const x = deterministicRange(seed * 3 + 1, -WORLD_HALF_SIZE + 18, WORLD_HALF_SIZE - 18);
    const z = deterministicRange(seed * 3 + 2, -WORLD_HALF_SIZE + 18, WORLD_HALF_SIZE - 18);
    if (Math.hypot(x, z) < 7.5) continue;
    const roadDist = getDistanceToRoad(x, z);
    if (roadDist < 4.3 || roadDist > 8.8) continue;
    if (isNearAnyZone(x, z, 2.5)) continue;
    if (Math.hypot(x - LAKE_CENTER.x, z - LAKE_CENTER.z) < LAKE_CENTER.radius + 1) continue;
    if (Math.hypot(x - BOWLING_CENTER.x, z - BOWLING_CENTER.z) < BOWLING_CENTER.radius) continue;

    const y = getTerrainHeight(x, z);
    if (y < -0.5 || y > 7.5) continue;
    const s = deterministicRange(seed * 3 + 3, 3.8, 6.4);
    items.push({
      x,
      y: y - 0.06,
      z,
      sx: s,
      sy: s * deterministicRange(seed * 3 + 4, 1.0, 1.45),
      sz: s,
      rotY: deterministicRange(seed * 3 + 5, 0, Math.PI * 2),
    });
  }
  return items;
}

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
  const quality = useWorldStore((state) => state.quality);
  const roadGrassCount =
    quality === 'high'
      ? ROADSIDE_GRASS_HIGH
      : quality === 'medium'
        ? ROADSIDE_GRASS_MED
        : ROADSIDE_GRASS_LOW;

  // Kenney grass/flower GLBs are ~0.19-0.25 raw units tall, so scale 3.5-6.5x for lush meadows
  const grassItems = useMemo(() => generateFoliage(GRASS_COUNT, 2000, 3.6, 6.2), []);
  const roadsideGrassItems = useMemo(() => generateRoadsideGrass(roadGrassCount, 9000), [roadGrassCount]);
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
        url={NATURE_MODEL_PATHS.grassLarge}
        items={roadsideGrassItems}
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
