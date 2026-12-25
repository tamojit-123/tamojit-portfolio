import { deterministicRange } from '@/lib/deterministic';
import { getDistanceToRoad, getTerrainHeight, WORLD_HALF_SIZE } from './terrainHeight';
import { isNearAnyZone } from './worldZones';

export const TREE_COUNT = 160;
export const ROCK_COUNT = 64;
export const TOWER_COUNT = 96;

export interface TreeObstacle {
  x: number;
  y: number;
  z: number;
  scale: number;
  rotY: number;
}

export interface RockObstacle {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  rotY: number;
}

export interface TowerObstacle {
  x: number;
  y: number;
  z: number;
  h: number;
  w: number;
  d: number;
}

function generateTrees(): TreeObstacle[] {
  const items: TreeObstacle[] = [];
  let seed = 10;
  while (items.length < TREE_COUNT && seed < 4000) {
    seed += 1;
    const x = deterministicRange(seed * 3 + 1, -WORLD_HALF_SIZE + 14, WORLD_HALF_SIZE - 14);
    const z = deterministicRange(seed * 3 + 2, -WORLD_HALF_SIZE + 14, WORLD_HALF_SIZE - 14);
    if (isNearAnyZone(x, z, 9)) continue;
    if (getDistanceToRoad(x, z) < 7.5) continue;
    const y = getTerrainHeight(x, z);
    if (y < -1.0) continue;
    items.push({
      x,
      y,
      z,
      scale: deterministicRange(seed * 3 + 3, 0.95, 2.2),
      rotY: deterministicRange(seed * 3 + 4, 0, Math.PI * 2),
    });
  }
  return items;
}

function generateRocks(): RockObstacle[] {
  const items: RockObstacle[] = [];
  let seed = 500;
  while (items.length < ROCK_COUNT && seed < 3000) {
    seed += 1;
    const x = deterministicRange(seed * 5 + 1, -WORLD_HALF_SIZE + 14, WORLD_HALF_SIZE - 14);
    const z = deterministicRange(seed * 5 + 2, -WORLD_HALF_SIZE + 14, WORLD_HALF_SIZE - 14);
    if (isNearAnyZone(x, z, 8)) continue;
    if (getDistanceToRoad(x, z) < 7) continue;
    const y = getTerrainHeight(x, z);
    if (y < -1.2) continue;
    items.push({
      x,
      y,
      z,
      sx: deterministicRange(seed * 5 + 3, 0.9, 2.2),
      sy: deterministicRange(seed * 5 + 4, 0.5, 1.4),
      sz: deterministicRange(seed * 5 + 5, 0.9, 2.0),
      rotY: deterministicRange(seed * 5 + 6, 0, Math.PI * 2),
    });
  }
  return items;
}

function generateTowers(): TowerObstacle[] {
  const items: TowerObstacle[] = [];
  let seed = 900;
  while (items.length < TOWER_COUNT && seed < 5000) {
    seed += 1;
    const x = deterministicRange(seed * 4 + 1, -WORLD_HALF_SIZE + 14, WORLD_HALF_SIZE - 14);
    const z = deterministicRange(seed * 4 + 2, -WORLD_HALF_SIZE + 14, WORLD_HALF_SIZE - 14);
    if (isNearAnyZone(x, z, 10)) continue;
    if (getDistanceToRoad(x, z) < 8.5) continue;
    const y = getTerrainHeight(x, z);
    if (y < -1.0) continue;
    items.push({
      x,
      y,
      z,
      h: deterministicRange(seed * 4 + 3, 10, 38),
      w: deterministicRange(seed * 4 + 4, 2.0, 4.4),
      d: deterministicRange(seed * 4 + 5, 2.0, 4.4),
    });
  }
  return items;
}

export const NATURE_TREES = generateTrees();
export const NATURE_ROCKS = generateRocks();
export const TRON_TOWERS = generateTowers();
