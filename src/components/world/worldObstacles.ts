import { deterministicRange } from '@/lib/deterministic';
import { getDistanceToRoad, getTerrainHeight, WORLD_HALF_SIZE } from './terrainHeight';
import { isNearAnyZone } from './worldZones';

export const TREE_COUNT = 210;
export const ROCK_COUNT = 78;
export const TOWER_COUNT = 96;

export const CAMP_CENTER = { x: -34, z: 18, radius: 13 };
export const LAKE_CENTER = { x: 42, z: 24, radius: 16 };
export const WATERFALL_POS = { x: 42, z: 4, radius: 6 };
export const BOWLING_CENTER = { x: -29, z: 0, radius: 11 };

export type TreeSpecies = 'pine' | 'pineTall' | 'oak' | 'default' | 'plateau';
export type RockVariant = 'large' | 'small';

export interface TreeObstacle {
  x: number;
  y: number;
  z: number;
  scale: number;
  rotY: number;
  species: TreeSpecies;
}

export interface RockObstacle {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  rotY: number;
  variant: RockVariant;
}

export interface TowerObstacle {
  x: number;
  y: number;
  z: number;
  h: number;
  w: number;
  d: number;
}

const TREE_SPECIES_LIST: TreeSpecies[] = ['pine', 'pineTall', 'oak', 'default', 'plateau'];

function isInLandmarkClearing(x: number, z: number, extraPadding = 0): boolean {
  if (Math.hypot(x - CAMP_CENTER.x, z - CAMP_CENTER.z) < CAMP_CENTER.radius + extraPadding) {
    return true;
  }
  if (Math.hypot(x - LAKE_CENTER.x, z - LAKE_CENTER.z) < LAKE_CENTER.radius + extraPadding) {
    return true;
  }
  if (Math.hypot(x - WATERFALL_POS.x, z - WATERFALL_POS.z) < WATERFALL_POS.radius + extraPadding) {
    return true;
  }
  if (Math.hypot(x - BOWLING_CENTER.x, z - BOWLING_CENTER.z) < BOWLING_CENTER.radius + extraPadding) {
    return true;
  }
  return false;
}

function generateTrees(): TreeObstacle[] {
  const items: TreeObstacle[] = [];
  let seed = 10;
  while (items.length < TREE_COUNT && seed < 5000) {
    seed += 1;
    const x = deterministicRange(seed * 3 + 1, -WORLD_HALF_SIZE + 14, WORLD_HALF_SIZE - 14);
    const z = deterministicRange(seed * 3 + 2, -WORLD_HALF_SIZE + 14, WORLD_HALF_SIZE - 14);
    if (isNearAnyZone(x, z, 9.5)) continue;
    if (getDistanceToRoad(x, z) < 7.5) continue;
    if (isInLandmarkClearing(x, z, 1.5)) continue;
    const y = getTerrainHeight(x, z);
    if (y < -0.9) continue;

    // Pick species weighted by elevation for a more believable valley biome
    let species: TreeSpecies;
    if (y > 4.2) {
      species = seed % 3 === 0 ? 'plateau' : 'pineTall';
    } else if (y > 1.8) {
      species = TREE_SPECIES_LIST[seed % TREE_SPECIES_LIST.length];
    } else {
      species = seed % 2 === 0 ? 'oak' : seed % 3 === 0 ? 'default' : 'pine';
    }

    items.push({
      x,
      y,
      z,
      // Kenney tree GLBs are ~1.23–1.71 raw units tall -> scale 4.8–8.8x for lush 7–14m trees
      scale: deterministicRange(seed * 3 + 3, 4.8, 8.8),
      rotY: deterministicRange(seed * 3 + 4, 0, Math.PI * 2),
      species,
    });
  }
  return items;
}

function generateRocks(): RockObstacle[] {
  const items: RockObstacle[] = [];
  let seed = 500;
  while (items.length < ROCK_COUNT && seed < 3500) {
    seed += 1;
    const x = deterministicRange(seed * 5 + 1, -WORLD_HALF_SIZE + 14, WORLD_HALF_SIZE - 14);
    const z = deterministicRange(seed * 5 + 2, -WORLD_HALF_SIZE + 14, WORLD_HALF_SIZE - 14);
    if (isNearAnyZone(x, z, 8.5)) continue;
    if (getDistanceToRoad(x, z) < 7.2) continue;
    if (Math.hypot(x - CAMP_CENTER.x, z - CAMP_CENTER.z) < CAMP_CENTER.radius) continue;
    if (Math.hypot(x - BOWLING_CENTER.x, z - BOWLING_CENTER.z) < BOWLING_CENTER.radius) continue;
    const distLake = Math.hypot(x - LAKE_CENTER.x, z - LAKE_CENTER.z);
    if (distLake < LAKE_CENTER.radius - 2.5) continue;
    const y = getTerrainHeight(x, z);
    if (y < -1.1) continue;

    items.push({
      x,
      y,
      z,
      // Kenney rock GLBs are ~0.19–0.26 raw units tall -> scale up for real boulders
      sx: deterministicRange(seed * 5 + 3, 3.6, 7.6),
      sy: deterministicRange(seed * 5 + 4, 3.4, 7.2),
      sz: deterministicRange(seed * 5 + 5, 3.6, 7.2),
      rotY: deterministicRange(seed * 5 + 6, 0, Math.PI * 2),
      variant: seed % 2 === 0 ? 'large' : 'small',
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
