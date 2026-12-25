export const WORLD_HALF_SIZE = 150;
export const WORLD_SIZE = WORLD_HALF_SIZE * 2;
export const HEIGHTFIELD_SEGMENTS = 64;
export const HEIGHTFIELD_CELL = WORLD_SIZE / HEIGHTFIELD_SEGMENTS;

export interface ZonePlateau {
  x: number;
  z: number;
  radius: number;
  elevation: number;
}

// Keep spawn clearing and zone plateaus in sync with worldZones.ts
export const ZONE_PLATEAUS: ZonePlateau[] = [
  { x: 0, z: -68, radius: 13, elevation: 1.8 }, // about
  { x: 82, z: -34, radius: 13, elevation: 2.6 }, // experience
  { x: 68, z: 66, radius: 13, elevation: 1.2 }, // projects
  { x: -74, z: 58, radius: 13, elevation: 2.2 }, // skills
  { x: -88, z: -28, radius: 13, elevation: 3.4 }, // education
  { x: 12, z: 102, radius: 13, elevation: 0.8 }, // contact
];

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Deterministic single-source-of-truth terrain elevation used by BOTH
 * visual geometry and the Rapier HeightfieldCollider.
 */
export function getTerrainHeight(x: number, z: number): number {
  const distFromCenter = Math.hypot(x, z);

  // Rolling valley hills & gentle cross-ridges
  const h1 = Math.sin(x * 0.028) * Math.cos(z * 0.024) * 3.8;
  const h2 = Math.sin((x + z) * 0.042) * 1.6;
  const h3 = Math.cos((x - z) * 0.017) * 2.1;

  // Natural outer coastal ridges around the edge (no artificial walls)
  const outerRing = smoothstep(95, 146, distFromCenter) * 7.5;
  const islandDrop = smoothstep(138, 165, distFromCenter) * -10.0;

  let h = (h1 + h2 + h3) * smoothstep(12, 34, distFromCenter) + outerRing + islandDrop;

  // Flat central spawn clearing
  const spawnBlend = 1 - smoothstep(10, 22, distFromCenter);
  h = h * (1 - spawnBlend);

  // Smoothly flatten each portfolio zone plateau
  for (const plateau of ZONE_PLATEAUS) {
    const d = Math.hypot(x - plateau.x, z - plateau.z);
    if (d < plateau.radius + 16) {
      const blend = 1 - smoothstep(plateau.radius - 2, plateau.radius + 16, d);
      h = h * (1 - blend) + plateau.elevation * blend;
    }
  }

  // Gently level winding spoke roads toward each zone for smooth driving
  const roadDist = getDistanceToRoad(x, z);
  if (roadDist < 8) {
    const roadBlend = (1 - smoothstep(3.2, 8, roadDist)) * 0.35;
    h = h * (1 - roadBlend);
  }

  return h;
}

/**
 * Computes approximate distance to the nearest winding spoke road
 * from spawn (0, 0) to any zone plateau.
 */
export function getDistanceToRoad(x: number, z: number): number {
  let minDist = Infinity;

  for (let i = 0; i < ZONE_PLATEAUS.length; i++) {
    const zone = ZONE_PLATEAUS[i];
    const len = Math.hypot(zone.x, zone.z);
    if (len < 1) continue;

    // Project point onto ray (0,0) -> (zone.x, zone.z)
    const dirX = zone.x / len;
    const dirZ = zone.z / len;
    const proj = Math.max(0, Math.min(len, x * dirX + z * dirZ));

    // Gentle S-curve perpendicular wobble so roads feel natural & winding
    const t = proj / len;
    const wobble = Math.sin(t * Math.PI * 2) * (i % 2 === 0 ? 7.5 : -7.5) * Math.sin(t * Math.PI);
    const perpX = -dirZ;
    const perpZ = dirX;

    const roadX = dirX * proj + perpX * wobble;
    const roadZ = dirZ * proj + perpZ * wobble;
    const d = Math.hypot(x - roadX, z - roadZ);
    if (d < minDist) minDist = d;
  }

  return minDist;
}

export function isOnRoad(x: number, z: number, halfWidth = 4.2): boolean {
  return getDistanceToRoad(x, z) <= halfWidth;
}

/**
 * Generates curved road sample points [x, y, z] for a given zone index.
 */
export function getRoadPoints(zoneIndex: number, samples = 28): Array<[number, number, number]> {
  const zone = ZONE_PLATEAUS[zoneIndex];
  if (!zone) return [];
  const len = Math.hypot(zone.x, zone.z);
  const dirX = zone.x / len;
  const dirZ = zone.z / len;
  const perpX = -dirZ;
  const perpZ = dirX;

  const pts: Array<[number, number, number]> = [];
  for (let s = 0; s <= samples; s++) {
    const t = s / samples;
    const dist = t * len;
    const wobble = Math.sin(t * Math.PI * 2) * (zoneIndex % 2 === 0 ? 7.5 : -7.5) * Math.sin(t * Math.PI);
    const rx = dirX * dist + perpX * wobble;
    const rz = dirZ * dist + perpZ * wobble;
    pts.push([rx, getTerrainHeight(rx, rz), rz]);
  }
  return pts;
}

/**
 * Builds the flat column-major heights array expected by Rapier's HeightfieldCollider:
 * index = row + col * nrows where row = z index, col = x index.
 */
export function buildHeightfieldData(): Float32Array {
  const count = HEIGHTFIELD_SEGMENTS + 1;
  const heights = new Float32Array(count * count);
  for (let col = 0; col < count; col++) {
    const x = -WORLD_HALF_SIZE + col * HEIGHTFIELD_CELL;
    for (let row = 0; row < count; row++) {
      const z = -WORLD_HALF_SIZE + row * HEIGHTFIELD_CELL;
      heights[col * count + row] = getTerrainHeight(x, z);
    }
  }
  return heights;
}
