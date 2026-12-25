import { deterministicRange } from '@/lib/deterministic';
import { WORLD_HALF_SIZE } from './Terrain';
import { isNearAnyZone } from './worldZones';

export const TREE_COUNT = 78;
export const ROCK_COUNT = 34;
export const TOWER_COUNT = 52;

export interface TreeObstacle {
  x: number;
  z: number;
  scale: number;
  rotY: number;
}

export interface RockObstacle {
  x: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  rotY: number;
}

export interface TowerObstacle {
  x: number;
  z: number;
  h: number;
  w: number;
  d: number;
}

function generateTrees(): TreeObstacle[] {
  const items: TreeObstacle[] = [];
  let seed = 10;
  while (items.length < TREE_COUNT && seed < 1200) {
    seed += 1;
    const x = deterministicRange(seed * 3 + 1, -WORLD_HALF_SIZE + 4, WORLD_HALF_SIZE - 4);
    const z = deterministicRange(seed * 3 + 2, -WORLD_HALF_SIZE + 4, WORLD_HALF_SIZE - 4);
    if (isNearAnyZone(x, z, 5.5)) continue;
    items.push({
      x,
      z,
      scale: deterministicRange(seed * 3 + 3, 0.85, 1.8),
      rotY: deterministicRange(seed * 3 + 4, 0, Math.PI * 2),
    });
  }
  return items;
}

function generateRocks(): RockObstacle[] {
  const items: RockObstacle[] = [];
  let seed = 500;
  while (items.length < ROCK_COUNT && seed < 1400) {
    seed += 1;
    const x = deterministicRange(seed * 5 + 1, -WORLD_HALF_SIZE + 5, WORLD_HALF_SIZE - 5);
    const z = deterministicRange(seed * 5 + 2, -WORLD_HALF_SIZE + 5, WORLD_HALF_SIZE - 5);
    if (isNearAnyZone(x, z, 4.5)) continue;
    items.push({
      x,
      z,
      sx: deterministicRange(seed * 5 + 3, 0.7, 1.6),
      sy: deterministicRange(seed * 5 + 4, 0.4, 1.0),
      sz: deterministicRange(seed * 5 + 5, 0.7, 1.5),
      rotY: deterministicRange(seed * 5 + 6, 0, Math.PI * 2),
    });
  }
  return items;
}

function generateTowers(): TowerObstacle[] {
  const items: TowerObstacle[] = [];
  let seed = 900;
  while (items.length < TOWER_COUNT && seed < 1800) {
    seed += 1;
    const x = deterministicRange(seed * 4 + 1, -WORLD_HALF_SIZE + 4, WORLD_HALF_SIZE - 4);
    const z = deterministicRange(seed * 4 + 2, -WORLD_HALF_SIZE + 4, WORLD_HALF_SIZE - 4);
    if (isNearAnyZone(x, z, 6.0)) continue;
    items.push({
      x,
      z,
      h: deterministicRange(seed * 4 + 3, 5, 20),
      w: deterministicRange(seed * 4 + 4, 1.4, 2.8),
      d: deterministicRange(seed * 4 + 5, 1.4, 2.8),
    });
  }
  return items;
}

export const NATURE_TREES = generateTrees();
export const NATURE_ROCKS = generateRocks();
export const TRON_TOWERS = generateTowers();
