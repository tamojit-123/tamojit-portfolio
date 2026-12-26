import { create } from 'zustand';

export const TOTAL_COLLECTIBLES = 12;
export const TOTAL_CHECKPOINTS = 6;
export const TOTAL_BOWLING_PINS = 10;
const STORAGE_KEY = 'tamojit-world-progress-v2';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first-steps', title: 'First Steps', description: 'Visit your first portfolio destination.' },
  { id: 'portfolio-tour', title: 'Portfolio Tour', description: 'Visit all 6 portfolio zones.' },
  { id: 'orb-hunter', title: 'Orb Hunter', description: 'Collect 6 glowing forest orbs.' },
  { id: 'master-collector', title: 'Master Collector', description: 'Collect all 12 glowing forest orbs.' },
  { id: 'speed-demon', title: 'Speed Demon', description: 'Finish a 6-gate time-trial race.' },
  { id: 'letter-wrecker', title: 'Letter Wrecker', description: 'Knock into the TAMOJIT monoliths.' },
];

interface PersistedProgress {
  collectedIds: string[];
  bestTimeMs: number | null;
  unlockedAchievements: string[];
  bestJumpMeters: number | null;
  bowlingStrikes: number;
  bowlingBestScore: number;
}

export interface GameToastMessage {
  id: number;
  title: string;
  subtitle?: string;
}

interface GameState {
  collectedIds: string[];
  bestTimeMs: number | null;
  unlockedAchievements: string[];
  bestJumpMeters: number | null;
  bowlingStrikes: number;
  bowlingScore: number;
  bowlingBestScore: number;
  bowlingKnocked: number;
  bowlingResetKey: number;
  achievementsOpen: boolean;
  raceActive: boolean;
  raceStartAt: number | null;
  raceCheckpoint: number;
  toast: GameToastMessage | null;
  hydrateProgress: () => void;
  collectItem: (id: string) => boolean;
  unlockAchievement: (id: string) => boolean;
  setAchievementsOpen: (open: boolean) => void;
  recordJump: (distanceMeters: number, airSeconds: number) => boolean;
  setBowlingKnocked: (count: number) => void;
  resetBowlingPins: () => void;
  startRace: (nowMs?: number) => void;
  advanceCheckpoint: (index: number, nowMs?: number) => {
    advanced: boolean;
    finished: boolean;
    timeMs?: number;
    isBest?: boolean;
  };
  cancelRace: () => void;
  showToast: (title: string, subtitle?: string) => void;
  clearToast: () => void;
  resetProgress: () => void;
}

const EMPTY_PROGRESS: PersistedProgress = {
  collectedIds: [],
  bestTimeMs: null,
  unlockedAchievements: [],
  bestJumpMeters: null,
  bowlingStrikes: 0,
  bowlingBestScore: 0,
};

function readPersisted(): PersistedProgress {
  if (typeof window === 'undefined') return EMPTY_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<PersistedProgress>;
    return {
      collectedIds: Array.isArray(parsed.collectedIds) ? parsed.collectedIds : [],
      bestTimeMs: typeof parsed.bestTimeMs === 'number' ? parsed.bestTimeMs : null,
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
        ? parsed.unlockedAchievements
        : [],
      bestJumpMeters: typeof parsed.bestJumpMeters === 'number' ? parsed.bestJumpMeters : null,
      bowlingStrikes:
        typeof parsed.bowlingStrikes === 'number' && Number.isFinite(parsed.bowlingStrikes)
          ? parsed.bowlingStrikes
          : 0,
      bowlingBestScore:
        typeof parsed.bowlingBestScore === 'number' && Number.isFinite(parsed.bowlingBestScore)
          ? parsed.bowlingBestScore
          : 0,
    };
  } catch {
    return EMPTY_PROGRESS;
  }
}

function writePersisted(data: PersistedProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function snapshotPersisted(state: GameState): PersistedProgress {
  return {
    collectedIds: state.collectedIds,
    bestTimeMs: state.bestTimeMs,
    unlockedAchievements: state.unlockedAchievements,
    bestJumpMeters: state.bestJumpMeters,
    bowlingStrikes: state.bowlingStrikes,
    bowlingBestScore: state.bowlingBestScore,
  };
}

export const useGameStore = create<GameState>((set, get) => ({
  ...EMPTY_PROGRESS,
  bowlingScore: 0,
  bowlingKnocked: 0,
  bowlingResetKey: 0,
  achievementsOpen: false,
  raceActive: false,
  raceStartAt: null,
  raceCheckpoint: 0,
  toast: null,

  hydrateProgress: () => {
    const saved = readPersisted();
    set({
      collectedIds: saved.collectedIds,
      bestTimeMs: saved.bestTimeMs,
      unlockedAchievements: saved.unlockedAchievements,
      bestJumpMeters: saved.bestJumpMeters,
      bowlingStrikes: saved.bowlingStrikes,
      bowlingBestScore: saved.bowlingBestScore,
    });
  },

  unlockAchievement: (id) => {
    const state = get();
    if (state.unlockedAchievements.includes(id)) return false;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return false;
    const next = [...state.unlockedAchievements, id];
    writePersisted({ ...snapshotPersisted(state), unlockedAchievements: next });
    set({
      unlockedAchievements: next,
      toast: {
        id: (state.toast?.id ?? 0) + 1,
        title: `Achievement Unlocked: ${def.title}`,
        subtitle: def.description,
      },
    });
    return true;
  },

  setAchievementsOpen: (open) => set({ achievementsOpen: open }),

  collectItem: (id) => {
    const state = get();
    if (state.collectedIds.includes(id)) return false;
    const next = [...state.collectedIds, id];
    writePersisted({ ...snapshotPersisted(state), collectedIds: next });
    set({
      collectedIds: next,
      toast: {
        id: (state.toast?.id ?? 0) + 1,
        title: `Orb Collected (${next.length}/${TOTAL_COLLECTIBLES})`,
        subtitle:
          next.length === TOTAL_COLLECTIBLES
            ? 'All valley artifacts discovered!'
            : 'Keep exploring to find them all',
      },
    });
    if (next.length >= 6) get().unlockAchievement('orb-hunter');
    if (next.length >= TOTAL_COLLECTIBLES) get().unlockAchievement('master-collector');
    return true;
  },

  recordJump: (distanceMeters, airSeconds) => {
    if (!Number.isFinite(distanceMeters) || distanceMeters < 4) return false;
    const rounded = Math.round(distanceMeters * 10) / 10;
    const state = get();
    const prevBest = state.bestJumpMeters ?? 0;
    const isBest = rounded > prevBest;
    const nextBest = isBest ? rounded : state.bestJumpMeters;
    if (isBest) {
      writePersisted({ ...snapshotPersisted(state), bestJumpMeters: nextBest });
    }
    set({
      bestJumpMeters: nextBest,
      toast: {
        id: (state.toast?.id ?? 0) + 1,
        title: isBest ? `New Jump Record: ${rounded.toFixed(1)} m!` : `Big Air: ${rounded.toFixed(1)} m`,
        subtitle: `${airSeconds.toFixed(2)}s airtime`,
      },
    });
    return isBest;
  },

  setBowlingKnocked: (count) => {
    const clamped = Math.max(0, Math.min(TOTAL_BOWLING_PINS, count));
    const state = get();
    if (clamped === state.bowlingKnocked) return;
    const isNewStrike = clamped === TOTAL_BOWLING_PINS && state.bowlingKnocked < TOTAL_BOWLING_PINS;
    const deltaPins = Math.max(0, clamped - state.bowlingKnocked);
    const nextScore = state.bowlingScore + deltaPins * 10 + (isNewStrike ? 50 : 0);
    const isNewBestScore = nextScore > state.bowlingBestScore;
    const nextBestScore = isNewBestScore ? nextScore : state.bowlingBestScore;

    if (isNewStrike) {
      const nextStrikes = state.bowlingStrikes + 1;
      writePersisted({
        ...snapshotPersisted(state),
        bowlingStrikes: nextStrikes,
        bowlingBestScore: nextBestScore,
      });
      set({
        bowlingKnocked: clamped,
        bowlingStrikes: nextStrikes,
        bowlingScore: nextScore,
        bowlingBestScore: nextBestScore,
        toast: {
          id: (state.toast?.id ?? 0) + 1,
          title: `STRIKE! +50 Bonus · Score ${nextScore}`,
          subtitle: `Strikes: ${nextStrikes} · Best: ${nextBestScore} — Reset to bowl again`,
        },
      });
    } else {
      if (isNewBestScore) {
        writePersisted({ ...snapshotPersisted(state), bowlingBestScore: nextBestScore });
      }
      set({
        bowlingKnocked: clamped,
        bowlingScore: nextScore,
        bowlingBestScore: nextBestScore,
        toast:
          deltaPins > 0
            ? {
                id: (state.toast?.id ?? 0) + 1,
                title: `Bowling: ${clamped}/${TOTAL_BOWLING_PINS} Pins (+${deltaPins * 10})`,
                subtitle: `Score: ${nextScore} · Best: ${nextBestScore}`,
              }
            : state.toast,
      });
    }
  },

  resetBowlingPins: () =>
    set((state) => ({
      bowlingKnocked: 0,
      bowlingScore: 0,
      bowlingResetKey: state.bowlingResetKey + 1,
      toast: {
        id: (state.toast?.id ?? 0) + 1,
        title: 'Lane Reset!',
        subtitle: 'Drive the Rover into the bowling ball to score',
      },
    })),

  startRace: (nowMs = Date.now()) =>
    set((state) => ({
      raceActive: true,
      raceStartAt: nowMs,
      raceCheckpoint: 1,
      toast: {
        id: (state.toast?.id ?? 0) + 1,
        title: 'Time Trial Started!',
        subtitle: `Hit all ${TOTAL_CHECKPOINTS} checkpoints`,
      },
    })),

  advanceCheckpoint: (index, nowMs = Date.now()) => {
    const state = get();
    if (!state.raceActive) {
      if (index === 0) {
        get().startRace(nowMs);
        return { advanced: true, finished: false };
      }
      return { advanced: false, finished: false };
    }

    if (index !== state.raceCheckpoint) {
      return { advanced: false, finished: false };
    }

    const nextCheckpoint = index + 1;
    if (nextCheckpoint < TOTAL_CHECKPOINTS) {
      set({ raceCheckpoint: nextCheckpoint });
      return { advanced: true, finished: false };
    }

    const elapsed = Math.max(100, nowMs - (state.raceStartAt ?? nowMs));
    const isBest = state.bestTimeMs === null || elapsed < state.bestTimeMs;
    const nextBest = isBest ? elapsed : state.bestTimeMs;
    writePersisted({ ...snapshotPersisted(state), bestTimeMs: nextBest });

    set({
      raceActive: false,
      raceStartAt: null,
      raceCheckpoint: 0,
      bestTimeMs: nextBest,
      toast: {
        id: (state.toast?.id ?? 0) + 1,
        title: isBest ? 'New Best Time!' : 'Race Finished!',
        subtitle: `${(elapsed / 1000).toFixed(2)}s`,
      },
    });
    get().unlockAchievement('speed-demon');
    return { advanced: true, finished: true, timeMs: elapsed, isBest };
  },

  cancelRace: () =>
    set({
      raceActive: false,
      raceStartAt: null,
      raceCheckpoint: 0,
    }),

  showToast: (title, subtitle) =>
    set((state) => ({
      toast: { id: (state.toast?.id ?? 0) + 1, title, subtitle },
    })),

  clearToast: () => set({ toast: null }),

  resetProgress: () => {
    writePersisted(EMPTY_PROGRESS);
    set({
      ...EMPTY_PROGRESS,
      bowlingKnocked: 0,
      bowlingResetKey: 0,
      achievementsOpen: false,
      raceActive: false,
      raceStartAt: null,
      raceCheckpoint: 0,
      toast: null,
    });
  },
}));
