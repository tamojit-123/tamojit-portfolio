import { getTerrainHeight } from '../terrainHeight';

export const SPAWN_X = 0;
export const SPAWN_Z = 0;

export const CAMERA_DISTANCE = 14.5;
export const CAMERA_HEIGHT = 7.4;
export const CAMERA_LOOK_Y = 1.5;
export const CAMERA_BASE_FOV = 52;

export interface VehicleMetrics {
  /** Lowest Y coordinate of the visual mesh in its own unshifted local space */
  modelMinY: number;
  /** Intended clearance between the lowest visual point and the ground surface */
  hoverClearance: number;
  /** Local Y shift applied to the visual vehicle group so bottom = hoverClearance */
  visualOffsetY: number;
  /** Physics cuboid collider half-extents [hx, hy, hz] */
  colliderHalfExtents: [number, number, number];
  /** Physics cuboid collider center Y (equals hy so collider bottom sits flush at y = 0) */
  colliderCenterY: number;
  /** Ground-locked contact shadow Y offset (above stone spawn plaza) */
  shadowY: number;
}

/**
 * Rover wheel geometry: WHEEL_RADIUS = 0.43, wheel centers at y = 0.43 -> modelMinY = 0.00.
 * Tires sit directly on the terrain surface (hoverClearance = 0).
 */
export const ROVER_WHEEL_RADIUS = 0.43;
export const ROVER_METRICS: VehicleMetrics = {
  modelMinY: 0,
  hoverClearance: 0,
  visualOffsetY: 0,
  colliderHalfExtents: [0.92, 0.72, 1.55],
  colliderCenterY: 0.72,
  shadowY: 0.055,
};

/**
 * Single source of truth for grounded spawn / respawn / teleport Y.
 */
export function getGroundedSpawnY(x: number, z: number): number {
  return getTerrainHeight(x, z);
}

export function getSpawnPosition(): [number, number, number] {
  return [SPAWN_X, getGroundedSpawnY(SPAWN_X, SPAWN_Z), SPAWN_Z];
}
