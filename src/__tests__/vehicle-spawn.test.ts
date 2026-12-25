import { describe, expect, it } from 'vitest';
import { getTerrainHeight } from '@/components/world/terrainHeight';
import {
  getGroundedSpawnY,
  getSpawnPosition,
  ROVER_METRICS,
  ROVER_WHEEL_RADIUS,
} from '@/components/world/vehicles/vehicleMetrics';
import { WORLD_ZONES } from '@/components/world/worldZones';

describe('vehicle spawn grounding metrics', () => {
  it('spawns the Rover exactly on the terrain surface at origin', () => {
    const [x, y, z] = getSpawnPosition();
    expect(x).toBe(0);
    expect(z).toBe(0);
    expect(y).toBe(getTerrainHeight(0, 0));
    expect(y).toBe(0);
  });

  it('keeps the Rover physics collider flush at local y = 0', () => {
    const roverBottom = ROVER_METRICS.colliderCenterY - ROVER_METRICS.colliderHalfExtents[1];
    expect(roverBottom).toBeCloseTo(0, 6);
  });

  it('grounds Rover wheels at y = 0 and keeps contact shadow above spawn plaza', () => {
    expect(ROVER_WHEEL_RADIUS - ROVER_WHEEL_RADIUS + ROVER_METRICS.visualOffsetY).toBeCloseTo(0, 6);
    expect(ROVER_METRICS.shadowY).toBeGreaterThan(0.04);
  });

  it('grounds fast-travel destinations directly onto actual terrain height', () => {
    for (const zone of WORLD_ZONES) {
      const targetY = getGroundedSpawnY(zone.position[0], zone.position[1]);
      expect(targetY).toBeCloseTo(getTerrainHeight(zone.position[0], zone.position[1]), 6);
      expect(targetY).toBeCloseTo(zone.elevation, 6);
    }
  });
});
