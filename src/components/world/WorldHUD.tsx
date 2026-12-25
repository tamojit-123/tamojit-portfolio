'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { FaArrowLeft } from 'react-icons/fa';
import ThemeToggle from '@/components/theme/ThemeToggle';
import { useWorldStore } from '@/stores/useWorldStore';
import type { PlayerReadout } from './PlayerController';
import PortfolioPanel from './PortfolioPanel';
import { WORLD_ZONES } from './worldZones';

interface WorldHUDProps {
  readout: PlayerReadout;
}

export default function WorldHUD({ readout }: WorldHUDProps) {
  const activeZone = useWorldStore((state) => state.activeZone);
  const openPanel = useWorldStore((state) => state.openPanel);
  const visitedZones = useWorldStore((state) => state.visitedZones);
  const setOpenPanel = useWorldStore((state) => state.setOpenPanel);
  const markZoneVisited = useWorldStore((state) => state.markZoneVisited);

  const activeZoneInfo = activeZone
    ? WORLD_ZONES.find((z) => z.id === activeZone) ?? null
    : null;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if ((key === 'e' || key === 'enter') && activeZone && !openPanel) {
        const target = event.target;
        if (
          target instanceof HTMLElement &&
          (target.tagName === 'BUTTON' ||
            target.tagName === 'A' ||
            target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA')
        ) {
          return;
        }
        event.preventDefault();
        setOpenPanel(activeZone);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeZone, openPanel, setOpenPanel]);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
      {/* Top bar */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="pointer-events-auto">
          <Link href="/" className="btn-cyber-secondary min-h-10 px-4 py-2 text-xs backdrop-blur-lg">
            <FaArrowLeft aria-hidden="true" />
            Back to Portfolio
          </Link>
        </div>

        {/* Quick-access zone pills */}
        <nav
          aria-label="Portfolio zones"
          className="pointer-events-auto hidden flex-wrap justify-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] p-1.5 backdrop-blur-lg md:flex"
        >
          {WORLD_ZONES.map((zone) => {
            const isOpen = openPanel === zone.id;
            const isVisited = visitedZones.includes(zone.id);
            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => {
                  markZoneVisited(zone.id);
                  setOpenPanel(isOpen ? null : zone.id);
                }}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                  isOpen
                    ? 'bg-[var(--accent-cyan)] text-[#050710]'
                    : 'text-[var(--text-secondary)] hover:bg-white/6 hover:text-white'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${
                    isVisited ? 'bg-[var(--accent-cyan)]' : 'bg-white/25'
                  } ${isOpen ? '!bg-[#050710]' : ''}`}
                />
                {zone.shortLabel}
              </button>
            );
          })}
        </nav>

        <div className="pointer-events-auto flex items-center gap-2">
          <span className="hidden rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-2 font-mono text-xs text-[var(--text-secondary)] backdrop-blur-lg sm:inline-flex">
            {visitedZones.length}/{WORLD_ZONES.length}
          </span>
          <ThemeToggle />
        </div>
      </div>

      {/* Proximity interaction prompt */}
      {activeZoneInfo && !openPanel && (
        <div className="pointer-events-auto self-center">
          <button
            type="button"
            onClick={() => setOpenPanel(activeZoneInfo.id)}
            className="btn-cyber min-h-11 px-5 py-2.5 text-xs backdrop-blur-lg"
          >
            Press E · Explore {activeZoneInfo.label}
          </button>
        </div>
      )}

      {/* Slide-over portfolio panel (stays open across theme switches) */}
      <PortfolioPanel />

      {/* Bottom bar */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="panel-soft px-4 py-3 text-xs text-[var(--text-secondary)]">
          <p className="font-semibold uppercase tracking-[0.16em] text-[var(--text-primary)]">
            Controls
          </p>
          <p className="mt-1">
            <span className="font-mono text-[var(--accent-cyan)]">WASD / Arrows</span> Drive ·{' '}
            <span className="font-mono text-[var(--accent-cyan)]">E</span> Open Zone ·{' '}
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
