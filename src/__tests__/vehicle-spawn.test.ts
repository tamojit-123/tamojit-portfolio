import { describe, expect, it } from 'vitest';
import { getTerrainHeight } from '@/components/world/terrainHeight';
import {
  getGroundedSpawnY,
  getSpawnPosition,
  HOVER_BIKE_METRICS,
  ROVER_METRICS,
  ROVER_WHEEL_RADIUS,
} from '@/components/world/vehicles/vehicleMetrics';
import { WORLD_ZONES } from '@/components/world/worldZones';

describe('vehicle spawn grounding metrics', () => {
  it('spawns both vehicles exactly on the terrain surface at origin', () => {
    const [x, y, z] = getSpawnPosition();
    expect(x).toBe(0);
    expect(z).toBe(0);
    expect(y).toBe(getTerrainHeight(0, 0));
    expect(y).toBe(0);
  });

  it('keeps both vehicle physics colliders flush at local y = 0', () => {
    const roverBottom = ROVER_METRICS.colliderCenterY - ROVER_METRICS.colliderHalfExtents[1];
    const bikeBottom =
      HOVER_BIKE_METRICS.colliderCenterY - HOVER_BIKE_METRICS.colliderHalfExtents[1];

    expect(roverBottom).toBeCloseTo(0, 6);
    expect(bikeBottom).toBeCloseTo(0, 6);
  });

  it('grounds Rover wheels at y = 0 and keeps HoverBike hovering cleanly above the grid', () => {
    // Rover wheel center = radius, so bottom rests at 0 with zero offset
    expect(ROVER_WHEEL_RADIUS - ROVER_WHEEL_RADIUS + ROVER_METRICS.visualOffsetY).toBeCloseTo(0, 6);
    // Rover shadow sits above Nature stone plaza (y = 0.04)
    expect(ROVER_METRICS.shadowY).toBeGreaterThan(0.04);

    // HoverBike lowest rear wheel extends to y = -0.12 in unshifted model space
    const bikeUnshiftedBottom = 0.54 - (0.46 + 0.2);
    expect(HOVER_BIKE_METRICS.modelMinY).toBeCloseTo(bikeUnshiftedBottom, 6);
    expect(
      HOVER_BIKE_METRICS.modelMinY + HOVER_BIKE_METRICS.visualOffsetY
    ).toBeCloseTo(HOVER_BIKE_METRICS.hoverClearance, 6);
    expect(HOVER_BIKE_METRICS.hoverClearance).toBeGreaterThan(0);
    // HoverBike shadow sits above Tron spawn ring (y = 0.05)
    expect(HOVER_BIKE_METRICS.shadowY).toBeGreaterThan(0.05);
  });

  it('grounds fast-travel destinations directly onto actual terrain height', () => {
    for (const zone of WORLD_ZONES) {
      const targetY = getGroundedSpawnY(zone.position[0], zone.position[1]);
      expect(targetY).toBeCloseTo(getTerrainHeight(zone.position[0], zone.position[1]), 6);
      expect(targetY).toBeCloseTo(zone.elevation, 6);
    }
  });
});
