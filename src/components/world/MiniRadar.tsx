'use client';

import { WORLD_HALF_SIZE } from './Terrain';
import { WORLD_ZONES } from './worldZones';
import { useThemeStore } from '@/stores/useThemeStore';
import { useWorldStore } from '@/stores/useWorldStore';
import type { PlayerReadout } from './PlayerController';

interface MiniRadarProps {
  readout: PlayerReadout;
}

const SIZE = 112;
const HALF = SIZE / 2;

export default function MiniRadar({ readout }: MiniRadarProps) {
  const theme = useThemeStore((state) => state.theme);
  const visitedZones = useWorldStore((state) => state.visitedZones);
  const requestTeleport = useWorldStore((state) => state.requestTeleport);
  const isNature = theme === 'nature';

  const toRadar = (coord: number) => HALF + (coord / WORLD_HALF_SIZE) * (HALF - 10);
  const px = Math.max(8, Math.min(SIZE - 8, toRadar(readout.x)));
  const pz = Math.max(8, Math.min(SIZE - 8, toRadar(readout.z)));

  return (
    <div
      aria-label="World minimap — click a zone dot to fast travel"
      className="pointer-events-auto relative hidden h-[112px] w-[112px] overflow-hidden rounded-full border border-[var(--line)] bg-[var(--surface)] backdrop-blur-lg sm:block"
    >
      {/* Subtle spoke lines */}
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
        {WORLD_ZONES.map((zone) => (
          <line
            key={zone.id}
            x1={HALF}
            y1={HALF}
            x2={toRadar(zone.position[0])}
            y2={toRadar(zone.position[1])}
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="1"
          />
        ))}
        <circle cx={HALF} cy={HALF} r={HALF - 2} fill="none" stroke="rgba(255,255,255,0.08)" />
      </svg>

      {/* Clickable zone dots for instant fast travel */}
      {WORLD_ZONES.map((zone) => {
        const zx = toRadar(zone.position[0]);
        const zz = toRadar(zone.position[1]);
        const visited = visitedZones.includes(zone.id);
        return (
          <button
            key={zone.id}
            type="button"
            title={`Travel to ${zone.label}`}
            aria-label={`Travel to ${zone.label}`}
            onClick={() => requestTeleport(zone.id)}
            style={{
              left: `${zx}px`,
              top: `${zz}px`,
              backgroundColor: isNature ? zone.natureColor : zone.tronColor,
              opacity: visited ? 1 : 0.72,
            }}
            className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full transition-transform hover:scale-150"
          />
        );
      })}

      {/* Player dot */}
      <span
        style={{ left: `${px}px`, top: `${pz}px` }}
        className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_8px_var(--accent-cyan)]"
      />
    </div>
  );
}
