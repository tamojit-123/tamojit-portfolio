'use client';

import { useEffect, useState } from 'react';
import { useWorldStore } from '@/stores/useWorldStore';
import { getGroundedSpawnY } from './vehicles/vehicleMetrics';
import { WORLD_ZONES } from './worldZones';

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
        const angle = Math.atan2(-zone.position[0], -zone.position[1]);
        executeTeleport({
          x: zone.position[0],
          y: getGroundedSpawnY(zone.position[0], zone.position[1]),
          z: zone.position[1],
          yaw: angle + Math.PI,
        });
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
