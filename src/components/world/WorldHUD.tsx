'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FaArrowLeft, FaBowlingBall, FaClock, FaFlagCheckered, FaGem, FaMoon, FaRedo, FaSun, FaTrophy, FaVolumeMute, FaVolumeUp } from 'react-icons/fa';
import ThemeToggle from '@/components/theme/ThemeToggle';
import { useThemeStore } from '@/stores/useThemeStore';
import { useWorldStore } from '@/stores/useWorldStore';
import { ACHIEVEMENTS, TOTAL_BOWLING_PINS, TOTAL_CHECKPOINTS, TOTAL_COLLECTIBLES, useGameStore } from '@/stores/useGameStore';
import type { PlayerReadout } from './PlayerController';
import PortfolioPanel from './PortfolioPanel';
import AudioManager from './AudioManager';
import TouchControls from './TouchControls';
import MiniRadar from './MiniRadar';
import FastTravelOverlay from './FastTravelOverlay';
import GameToast from './GameToast';
import AchievementsPanel from './AchievementsPanel';
import { WORLD_ZONES } from './worldZones';

interface WorldHUDProps {
  readout: PlayerReadout;
}

export default function WorldHUD({ readout }: WorldHUDProps) {
  const openPanel = useWorldStore((state) => state.openPanel);
  const visitedZones = useWorldStore((state) => state.visitedZones);
  const soundEnabled = useWorldStore((state) => state.soundEnabled);
  const introActive = useWorldStore((state) => state.introActive);
  const dayPhase = useWorldStore((state) => state.dayPhase);
  const theme = useThemeStore((state) => state.theme);
  const collectedCount = useGameStore((state) => state.collectedIds.length);
  const raceActive = useGameStore((state) => state.raceActive);
  const raceStartAt = useGameStore((state) => state.raceStartAt);
  const raceCheckpoint = useGameStore((state) => state.raceCheckpoint);
  const bestTime = useGameStore((state) => state.bestTimes[theme]);
  const bestJump = useGameStore((state) => state.bestJumpMeters[theme]);
  const bowlingKnocked = useGameStore((state) => state.bowlingKnocked);
  const resetBowlingPins = useGameStore((state) => state.resetBowlingPins);
  const unlockedCount = useGameStore((state) => state.unlockedAchievements.length);
  const setAchievementsOpen = useGameStore((state) => state.setAchievementsOpen);
  const unlockAchievement = useGameStore((state) => state.unlockAchievement);
  const cancelRace = useGameStore((state) => state.cancelRace);
  const setOpenPanel = useWorldStore((state) => state.setOpenPanel);
  const markZoneVisited = useWorldStore((state) => state.markZoneVisited);
  const toggleSound = useWorldStore((state) => state.toggleSound);
  const setIntroActive = useWorldStore((state) => state.setIntroActive);
  const cycleDayPhase = useWorldStore((state) => state.cycleDayPhase);

  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    if (!raceActive || !raceStartAt) return;
    const id = window.setInterval(() => {
      setElapsedMs(Date.now() - raceStartAt);
    }, 100);
    return () => window.clearInterval(id);
  }, [raceActive, raceStartAt]);

  useEffect(() => {
    if (visitedZones.length >= 1) unlockAchievement('first-steps');
    if (visitedZones.length >= WORLD_ZONES.length) unlockAchievement('portfolio-tour');
  }, [visitedZones.length, unlockAchievement]);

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
          <span
            title="Collectibles found"
            className="hidden items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-2 font-mono text-xs text-[var(--text-secondary)] backdrop-blur-lg sm:inline-flex"
          >
            <FaGem aria-hidden="true" className="text-[var(--accent-cyan)]" />
            {collectedCount}/{TOTAL_COLLECTIBLES}
          </span>
          <button
            type="button"
            onClick={() => setAchievementsOpen(true)}
            aria-label={`Achievements: ${unlockedCount} of ${ACHIEVEMENTS.length}`}
            title="Achievements"
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 font-mono text-xs text-[var(--text-primary)] backdrop-blur-lg transition-colors hover:border-[var(--line-strong)]"
          >
            <FaTrophy aria-hidden="true" className="text-amber-300" />
            <span>{unlockedCount}/{ACHIEVEMENTS.length}</span>
          </button>
          <button
            type="button"
            onClick={resetBowlingPins}
            aria-label={`Bowling pins down: ${bowlingKnocked} of ${TOTAL_BOWLING_PINS}. Click to reset pins.`}
            title="Reset west-lane bowling pins"
            className="hidden h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 font-mono text-xs text-[var(--text-secondary)] backdrop-blur-lg transition-colors hover:border-[var(--line-strong)] hover:text-[var(--text-primary)] lg:inline-flex"
          >
            <FaBowlingBall aria-hidden="true" className="text-[var(--accent-cyan)]" />
            <span>{bowlingKnocked}/{TOTAL_BOWLING_PINS}</span>
            {bowlingKnocked > 0 && <FaRedo aria-hidden="true" className="text-[10px]" />}
          </button>
          {bestJump !== undefined && bestJump > 0 && (
            <span
              title={`Best ${theme} jump distance`}
              className="hidden rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-2 font-mono text-xs text-[var(--text-secondary)] backdrop-blur-lg xl:inline-flex"
            >
              Jump {bestJump.toFixed(1)}m
            </span>
          )}
          {raceActive ? (
            <button
              type="button"
              onClick={cancelRace}
              title="Click to cancel time trial"
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--accent-cyan)]/70 bg-[var(--surface)] px-3 font-mono text-xs text-[var(--accent-cyan)] backdrop-blur-lg"
            >
              <FaFlagCheckered aria-hidden="true" />
              {((elapsedMs || 0) / 1000).toFixed(1)}s · {raceCheckpoint}/{TOTAL_CHECKPOINTS}
            </button>
          ) : bestTime !== undefined ? (
            <span
              title={`Best ${theme} time`}
              className="hidden items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-2 font-mono text-xs text-[var(--text-secondary)] backdrop-blur-lg md:inline-flex"
            >
              <FaFlagCheckered aria-hidden="true" className="text-amber-300" />
              {(bestTime / 1000).toFixed(1)}s
            </span>
          ) : null}
          {theme === 'nature' && (
            <button
              type="button"
              onClick={cycleDayPhase}
              aria-label={`Time of day: ${dayPhase}. Click to cycle.`}
              title={`Time of day: ${dayPhase}`}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 text-xs font-medium capitalize text-[var(--text-primary)] backdrop-blur-lg transition-colors hover:border-[var(--line-strong)]"
            >
              {dayPhase === 'night' ? (
                <FaMoon aria-hidden="true" className="text-[var(--accent-cyan)]" />
              ) : dayPhase === 'auto' ? (
                <FaClock aria-hidden="true" className="text-[var(--accent-cyan)]" />
              ) : (
                <FaSun aria-hidden="true" className="text-amber-300" />
              )}
              <span className="hidden sm:inline">{dayPhase}</span>
            </button>
          )}
          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundEnabled ? 'Mute ambience' : 'Enable ambience'}
            aria-pressed={soundEnabled}
            title={soundEnabled ? 'Mute ambience' : 'Enable ambience'}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--text-primary)] backdrop-blur-lg transition-colors hover:border-[var(--line-strong)]"
          >
            {soundEnabled ? <FaVolumeUp aria-hidden="true" /> : <FaVolumeMute aria-hidden="true" />}
          </button>
          <ThemeToggle />
        </div>
      </div>

      {/* Compact mobile zone pills */}
      <nav
        aria-label="Mobile portfolio zones"
        className="pointer-events-auto mt-2 flex gap-1.5 overflow-x-auto pb-1 md:hidden"
      >
        {WORLD_ZONES.map((zone) => {
          const isOpen = openPanel === zone.id;
          return (
            <button
              key={zone.id}
              type="button"
              onClick={() => {
                markZoneVisited(zone.id);
                setOpenPanel(isOpen ? null : zone.id);
              }}
              className={`shrink-0 cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium backdrop-blur-lg ${
                isOpen
                  ? 'border-[var(--accent-cyan)] bg-[var(--accent-cyan)] text-[#050710]'
                  : 'border-[var(--line)] bg-[var(--surface)] text-[var(--text-secondary)]'
              }`}
            >
              {zone.shortLabel}
            </button>
          );
        })}
      </nav>

      {/* Skip intro flyover button */}
      {introActive && (
        <div className="pointer-events-auto self-center">
          <button
            type="button"
            onClick={() => setIntroActive(false)}
            className="btn-cyber-secondary min-h-10 cursor-pointer px-5 py-2 text-xs backdrop-blur-lg"
          >
            Skip Intro
          </button>
        </div>
      )}

      {/* Slide-over portfolio panel (stays open across theme switches) */}
      <PortfolioPanel />

      {/* Fast travel fade transition */}
      <FastTravelOverlay />

      {/* Discovery & race notifications */}
      <GameToast />

      {/* Achievements trophy checklist */}
      <AchievementsPanel />

      {/* Ambient procedural audio */}
      <AudioManager />

      {/* Bottom bar */}
      <div className="flex flex-col gap-3">
        <TouchControls />

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="panel-soft hidden px-4 py-3 text-xs text-[var(--text-secondary)] lg:block">
            <p className="font-semibold uppercase tracking-[0.16em] text-[var(--text-primary)]">
              Controls
            </p>
            <p className="mt-1">
              <span className="font-mono text-[var(--accent-cyan)]">WASD / Arrows</span> Drive ·{' '}
              <span className="font-mono text-[var(--accent-cyan)]">Shift</span> Boost ·{' '}
              <span className="font-mono text-[var(--accent-cyan)]">Space</span> Jump ·{' '}
              <span className="font-mono text-[var(--accent-cyan)]">Drag</span> Look ·{' '}
              <span className="font-mono text-[var(--accent-cyan)]">T</span> Theme
            </p>
          </div>

          <div className="flex items-end gap-3">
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
            <MiniRadar readout={readout} />
          </div>
        </div>
      </div>
    </div>
  );
}
