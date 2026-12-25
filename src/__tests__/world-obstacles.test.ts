import { describe, expect, it } from 'vitest';
import { WORLD_HALF_SIZE } from '@/components/world/Terrain';
import {
  NATURE_ROCKS,
  NATURE_TREES,
  ROCK_COUNT,
  TOWER_COUNT,
  TREE_COUNT,
  TRON_TOWERS,
} from '@/components/world/worldObstacles';
import { WORLD_ZONES } from '@/components/world/worldZones';

describe('worldObstacles', () => {
  it('generates the expected counts within world bounds', () => {
    expect(NATURE_TREES.length).toBe(TREE_COUNT);
    expect(NATURE_ROCKS.length).toBe(ROCK_COUNT);
    expect(TRON_TOWERS.length).toBe(TOWER_COUNT);

    for (const item of [...NATURE_TREES, ...NATURE_ROCKS, ...TRON_TOWERS]) {
      expect(Math.abs(item.x)).toBeLessThan(WORLD_HALF_SIZE);
      expect(Math.abs(item.z)).toBeLessThan(WORLD_HALF_SIZE);
    }
  });

  it('keeps the spawn clearing and all 6 zone radii unobstructed', () => {
    const allObstacles = [...NATURE_TREES, ...NATURE_ROCKS, ...TRON_TOWERS];

    for (const obs of allObstacles) {
      expect(Math.hypot(obs.x, obs.z)).toBeGreaterThanOrEqual(16);
      for (const zone of WORLD_ZONES) {
        const dist = Math.hypot(obs.x - zone.position[0], obs.z - zone.position[1]);
        expect(dist).toBeGreaterThan(zone.radius);
      }
    }
  });
});
