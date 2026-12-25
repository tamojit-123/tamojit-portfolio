'use client';

import { WORLD_HALF_SIZE } from './Terrain';
import { WORLD_ZONES } from './worldZones';
import { useThemeStore } from '@/stores/useThemeStore';
import { useWorldStore } from '@/stores/useWorldStore';
import type { PlayerReadout } from './PlayerController';

interface MiniRadarProps {
  readout: PlayerReadout;
}

const SIZE = 84;
const HALF = SIZE / 2;

export default function MiniRadar({ readout }: MiniRadarProps) {
  const theme = useThemeStore((state) => state.theme);
  const visitedZones = useWorldStore((state) => state.visitedZones);
  const isNature = theme === 'nature';

  const toRadar = (coord: number) => HALF + (coord / WORLD_HALF_SIZE) * (HALF - 8);
  const px = Math.max(6, Math.min(SIZE - 6, toRadar(readout.x)));
  const pz = Math.max(6, Math.min(SIZE - 6, toRadar(readout.z)));

  return (
    <div
      aria-hidden="true"
      className="relative hidden h-[84px] w-[84px] overflow-hidden rounded-full border border-[var(--line)] bg-[var(--surface)] backdrop-blur-lg sm:block"
    >
      {/* Crosshair */}
      <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-white/8" />
      <div className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-white/8" />

      {/* Zone dots */}
      {WORLD_ZONES.map((zone) => {
        const zx = toRadar(zone.position[0]);
        const zz = toRadar(zone.position[1]);
        const visited = visitedZones.includes(zone.id);
        return (
          <span
            key={zone.id}
            style={{
              left: `${zx}px`,
              top: `${zz}px`,
              backgroundColor: isNature ? zone.natureColor : zone.tronColor,
              opacity: visited ? 1 : 0.65,
            }}
            className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full"
          />
        );
      })}

      {/* Player dot */}
      <span
        style={{ left: `${px}px`, top: `${pz}px` }}
        className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_8px_var(--accent-cyan)]"
      />
    </div>
  );
}
