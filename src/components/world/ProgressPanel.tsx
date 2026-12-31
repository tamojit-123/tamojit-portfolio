'use client';

import { useEffect } from 'react';
import {
  FaArrowUp,
  FaBowlingBall,
  FaCompass,
  FaFlagCheckered,
  FaGem,
  FaPlay,
  FaRedo,
  FaTimes,
  FaTrophy,
} from 'react-icons/fa';
import { useWorldStore, type QualityLevel } from '@/stores/useWorldStore';
import {
  ACHIEVEMENTS,
  TOTAL_BOWLING_PINS,
  TOTAL_CHECKPOINTS,
  TOTAL_COLLECTIBLES,
  useGameStore,
} from '@/stores/useGameStore';
import { WORLD_ZONES } from './worldZones';

interface ProgressPanelProps {
  open: boolean;
  onClose: () => void;
}

export default function ProgressPanel({ open, onClose }: ProgressPanelProps) {
  const visitedZones = useWorldStore((state) => state.visitedZones);
  const quality = useWorldStore((state) => state.quality);
  const qualityAuto = useWorldStore((state) => state.qualityAuto);
  const setQuality = useWorldStore((state) => state.setQuality);
  const setQualityAuto = useWorldStore((state) => state.setQualityAuto);
  const collectedCount = useGameStore((state) => state.collectedIds.length);
  const unlockedCount = useGameStore((state) => state.unlockedAchievements.length);
  const bestJump = useGameStore((state) => state.bestJumpMeters);
  const bowlingKnocked = useGameStore((state) => state.bowlingKnocked);
  const bowlingScore = useGameStore((state) => state.bowlingScore);
  const bowlingBestScore = useGameStore((state) => state.bowlingBestScore);
  const bowlingStrikes = useGameStore((state) => state.bowlingStrikes);
  const raceActive = useGameStore((state) => state.raceActive);
  const raceCheckpoint = useGameStore((state) => state.raceCheckpoint);
  const bestTime = useGameStore((state) => state.bestTimeMs);

  const setAchievementsOpen = useGameStore((state) => state.setAchievementsOpen);
  const resetBowlingPins = useGameStore((state) => state.resetBowlingPins);
  const startRace = useGameStore((state) => state.startRace);
  const cancelRace = useGameStore((state) => state.cancelRace);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Exploration Progress"
        className="panel w-full max-w-md border border-[var(--line-strong)] p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">Progress</h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Track your exploration, collectibles, and mini-games.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close progress"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] text-[var(--text-secondary)] hover:text-white"
          >
            <FaTimes aria-hidden="true" />
          </button>
        </div>

        <ul className="mt-5 space-y-2.5 text-sm">
          {/* Zones */}
          <li className="flex items-center justify-between rounded-xl border border-[var(--line)] bg-white/3 px-3.5 py-2.5">
            <span className="flex items-center gap-2.5 text-[var(--text-secondary)]">
              <FaCompass aria-hidden="true" className="text-[var(--accent-cyan)]" />
              Zones Visited
            </span>
            <span className="font-mono text-xs text-[var(--text-primary)]">
              {visitedZones.length} / {WORLD_ZONES.length}
            </span>
          </li>

          {/* Collectibles */}
          <li className="flex items-center justify-between rounded-xl border border-[var(--line)] bg-white/3 px-3.5 py-2.5">
            <span className="flex items-center gap-2.5 text-[var(--text-secondary)]">
              <FaGem aria-hidden="true" className="text-[var(--accent-cyan)]" />
              Forest Orbs
            </span>
            <span className="font-mono text-xs text-[var(--text-primary)]">
              {collectedCount} / {TOTAL_COLLECTIBLES}
            </span>
          </li>

          {/* Achievements */}
          <li className="flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-white/3 px-3.5 py-2.5">
            <span className="flex items-center gap-2.5 text-[var(--text-secondary)]">
              <FaTrophy aria-hidden="true" className="text-amber-300" />
              Achievements
            </span>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-[var(--text-primary)]">
                {unlockedCount} / {ACHIEVEMENTS.length}
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  setAchievementsOpen(true);
                }}
                className="cursor-pointer rounded-full border border-[var(--line)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--line-strong)]"
              >
                View
              </button>
            </div>
          </li>

          {/* Bowling */}
          <li className="flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-white/3 px-3.5 py-2.5">
            <div className="flex items-start gap-2.5">
              <FaBowlingBall aria-hidden="true" className="mt-0.5 text-[var(--accent-cyan)]" />
              <div>
                <p className="text-[var(--text-secondary)]">Bowling</p>
                <p className="font-mono text-[11px] text-[var(--text-muted)]">
                  {bowlingKnocked}/{TOTAL_BOWLING_PINS} pins · {bowlingScore} pt · Best {bowlingBestScore} pt · Strikes {bowlingStrikes}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={resetBowlingPins}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--line)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--line-strong)]"
            >
              <FaRedo aria-hidden="true" className="text-[10px]" />
              Reset
            </button>
          </li>

          {/* Best Jump */}
          <li className="flex items-center justify-between rounded-xl border border-[var(--line)] bg-white/3 px-3.5 py-2.5">
            <span className="flex items-center gap-2.5 text-[var(--text-secondary)]">
              <FaArrowUp aria-hidden="true" className="text-amber-300" />
              Best Jump
            </span>
            <span className="font-mono text-xs text-[var(--text-primary)]">
              {bestJump !== null && bestJump > 0 ? `${bestJump.toFixed(1)} m` : '—'}
            </span>
          </li>

          {/* Time Trial Race */}
          <li className="flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-white/3 px-3.5 py-2.5">
            <div className="flex items-start gap-2.5">
              <FaFlagCheckered aria-hidden="true" className="mt-0.5 text-amber-300" />
              <div>
                <p className="text-[var(--text-secondary)]">Time Trial Race</p>
                <p className="font-mono text-[11px] text-[var(--text-muted)]">
                  {raceActive
                    ? `In progress · Gate ${raceCheckpoint}/${TOTAL_CHECKPOINTS}`
                    : bestTime !== null
                      ? `Best ${(bestTime / 1000).toFixed(1)} s`
                      : 'Not started'}
                </p>
              </div>
            </div>
            {raceActive ? (
              <button
                type="button"
                onClick={cancelRace}
                className="shrink-0 cursor-pointer rounded-full border border-[var(--accent-cyan)]/70 px-3 py-1 text-xs font-medium text-[var(--accent-cyan)] transition-colors hover:bg-[var(--accent-cyan)]/10"
              >
                Cancel
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  startRace();
                  onClose();
                }}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--accent-cyan)] px-3 py-1 text-xs font-medium text-[#050710] transition-opacity hover:opacity-90"
              >
                <FaPlay aria-hidden="true" className="text-[9px]" />
                Start Race
              </button>
            )}
          </li>
        </ul>

        {/* Graphics Quality selector (Auto / High / Medium / Low) */}
        <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-white/3 px-3.5 py-2.5 text-xs">
          <span className="text-[var(--text-secondary)]">Quality</span>
          <div className="flex items-center gap-1" role="group" aria-label="Graphics quality">
            <button
              type="button"
              onClick={() => setQualityAuto(true)}
              aria-pressed={qualityAuto}
              className={`cursor-pointer rounded-full px-2.5 py-1 font-medium transition-colors ${
                qualityAuto
                  ? 'bg-[var(--accent-cyan)] text-[#050710]'
                  : 'text-[var(--text-secondary)] hover:text-white'
              }`}
            >
              Auto
            </button>
            {(['high', 'medium', 'low'] as QualityLevel[]).map((tier) => {
              const active = !qualityAuto && quality === tier;
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setQuality(tier, true)}
                  aria-pressed={active}
                  className={`cursor-pointer rounded-full px-2.5 py-1 font-medium capitalize transition-colors ${
                    active
                      ? 'bg-[var(--accent-cyan)] text-[#050710]'
                      : 'text-[var(--text-secondary)] hover:text-white'
                  }`}
                >
                  {tier}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
