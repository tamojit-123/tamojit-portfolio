'use client';

import Link from 'next/link';
import { FaArrowLeft } from 'react-icons/fa';
import ThemeToggle from '@/components/theme/ThemeToggle';
import type { PlayerReadout } from './PlayerController';

interface WorldHUDProps {
  readout: PlayerReadout;
}

export default function WorldHUD({ readout }: WorldHUDProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
      {/* Top bar */}
      <div className="flex items-start justify-between gap-3">
        <div className="pointer-events-auto">
          <Link href="/" className="btn-cyber-secondary min-h-10 px-4 py-2 text-xs backdrop-blur-lg">
            <FaArrowLeft aria-hidden="true" />
            Back to Portfolio
          </Link>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <ThemeToggle />
        </div>
      </div>

      {/* Bottom bar */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="panel-soft px-4 py-3 text-xs text-[var(--text-secondary)]">
          <p className="font-semibold uppercase tracking-[0.16em] text-[var(--text-primary)]">
            Controls
          </p>
          <p className="mt-1">
            <span className="font-mono text-[var(--accent-cyan)]">WASD / Arrows</span> Drive ·{' '}
            <span className="font-mono text-[var(--accent-cyan)]">Space</span> Brake ·{' '}
            <span className="font-mono text-[var(--accent-cyan)]">T</span> Switch Theme
          </p>
        </div>

        <div
          className="panel-soft px-4 py-3 font-mono text-xs text-[var(--text-secondary)]"
          aria-live="off"
        >
          <span>X {readout.x.toFixed(1)}</span>
          <span className="mx-2 text-[var(--text-muted)]">|</span>
          <span>Z {readout.z.toFixed(1)}</span>
          <span className="mx-2 text-[var(--text-muted)]">|</span>
          <span>{Math.round(readout.headingDeg)}°</span>
          <span className="mx-2 text-[var(--text-muted)]">|</span>
          <span>{readout.speed.toFixed(1)} m/s</span>
        </div>
      </div>
    </div>
  );
}
