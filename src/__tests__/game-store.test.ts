import { beforeEach, describe, expect, it } from 'vitest';
import {
  ACHIEVEMENTS,
  TOTAL_BOWLING_PINS,
  TOTAL_CHECKPOINTS,
  TOTAL_COLLECTIBLES,
  useGameStore,
} from '@/stores/useGameStore';

describe('useGameStore', () => {
  beforeEach(() => {
    useGameStore.getState().resetProgress();
  });

  it('collects unique orbs and persists them', () => {
    const store = useGameStore.getState();
    expect(store.collectItem('orb-1')).toBe(true);
    expect(store.collectItem('orb-1')).toBe(false);
    expect(store.collectItem('orb-2')).toBe(true);
    expect(useGameStore.getState().collectedIds).toEqual(['orb-1', 'orb-2']);
    expect(TOTAL_COLLECTIBLES).toBe(12);
  });

  it('tracks sequential race checkpoints and saves best time per theme', () => {
    const store = useGameStore.getState();
    const start = store.advanceCheckpoint(0, 'nature', 1000);
    expect(start.advanced).toBe(true);
    expect(useGameStore.getState().raceActive).toBe(true);

    // Out-of-order gate is ignored
    expect(useGameStore.getState().advanceCheckpoint(3, 'nature', 2000).advanced).toBe(false);

    for (let i = 1; i < TOTAL_CHECKPOINTS; i++) {
      const res = useGameStore.getState().advanceCheckpoint(i, 'nature', 1000 + i * 2000);
      expect(res.advanced).toBe(true);
      if (i === TOTAL_CHECKPOINTS - 1) {
        expect(res.finished).toBe(true);
        expect(res.isBest).toBe(true);
        expect(res.timeMs).toBe((TOTAL_CHECKPOINTS - 1) * 2000);
      }
    }

    expect(useGameStore.getState().bestTimes.nature).toBe(10000);
    expect(useGameStore.getState().raceActive).toBe(false);
    expect(useGameStore.getState().unlockedAchievements).toContain('speed-demon');
  });

  it('unlocks achievements once and ignores duplicates or unknown ids', () => {
    const store = useGameStore.getState();
    expect(ACHIEVEMENTS).toHaveLength(6);
    expect(store.unlockAchievement('letter-wrecker')).toBe(true);
    expect(store.unlockAchievement('letter-wrecker')).toBe(false);
    expect(store.unlockAchievement('non-existent')).toBe(false);
    expect(useGameStore.getState().unlockedAchievements).toEqual(['letter-wrecker']);
  });

  it('tracks per-theme best jump distance and bowling strikes', () => {
    const store = useGameStore.getState();
    expect(store.recordJump(2.0, 0.2, 'nature')).toBe(false);
    expect(store.recordJump(14.6, 1.1, 'nature')).toBe(true);
    expect(store.recordJump(11.2, 0.9, 'nature')).toBe(false);
    expect(useGameStore.getState().bestJumpMeters.nature).toBe(14.6);

    store.setBowlingKnocked(TOTAL_BOWLING_PINS);
    expect(useGameStore.getState().bowlingStrikes).toBe(1);
    store.resetBowlingPins();
    expect(useGameStore.getState().bowlingKnocked).toBe(0);
    expect(useGameStore.getState().bowlingResetKey).toBe(1);
  });
});
