'use client';

import { useEffect, useState } from 'react';
import { useWorldStore } from '@/stores/useWorldStore';
import { getGroundedSpawnY } from './vehicles/vehicleMetrics';
import { WORLD_ZONES, type WorldZone } from './worldZones';

const OPEN_SIDE_OFFSET = 5.0;

/**
 * Computes the travel spawn on the open approach side of a zone (facing its
 * pavilion landmark) so the third-person camera sits unobstructed behind the rover.
 */
export function getZoneTravelSpawn(zone: WorldZone) {
  const [x, z] = zone.position;
  // Points from the zone center toward the open central spawn clearing (0, 0)
  const angle = Math.atan2(-x, -z);
  const spawnX = x + Math.sin(angle) * OPEN_SIDE_OFFSET;
  const spawnZ = z + Math.cos(angle) * OPEN_SIDE_OFFSET;
  return {
    x: spawnX,
    y: getGroundedSpawnY(spawnX, spawnZ),
    z: spawnZ,
    // Player forward is (-sin(yaw), -cos(yaw)), so yaw = angle faces the pavilion
    yaw: angle,
  };
}

export default function FastTravelOverlay() {
  const teleportZoneId = useWorldStore((state) => state.teleportZoneId);
  const executeTeleport = useWorldStore((state) => state.executeTeleport);
  const finishTeleport = useWorldStore((state) => state.finishTeleport);
  const [phase, setPhase] = useState<'in' | 'out'>('in');

  useEffect(() => {
    if (!teleportZoneId) return;
    const resetId = window.requestAnimationFrame(() => setPhase('in'));

    const midTimer = window.setTimeout(() => {
      const zone = WORLD_ZONES.find((z) => z.id === teleportZoneId);
      if (zone) {
        executeTeleport(getZoneTravelSpawn(zone));
      }
      setPhase('out');
    }, 260);

    const endTimer = window.setTimeout(() => {
      finishTeleport();
    }, 560);

    return () => {
      window.cancelAnimationFrame(resetId);
      window.clearTimeout(midTimer);
      window.clearTimeout(endTimer);
    };
  }, [teleportZoneId, executeTeleport, finishTeleport]);

  if (!teleportZoneId) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-50 bg-[var(--bg)] transition-opacity duration-250 ${
        phase === 'in' ? 'opacity-95' : 'opacity-0'
      }`}
    />
  );
}
