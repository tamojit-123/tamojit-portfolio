import { create } from 'zustand';
import type { Theme as ThemeMode } from './useThemeStore';

export const TOTAL_COLLECTIBLES = 12;
export const TOTAL_CHECKPOINTS = 6;
const STORAGE_KEY = 'tamojit-world-progress-v1';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first-steps', title: 'First Steps', description: 'Visit your first portfolio destination.' },
  { id: 'portfolio-tour', title: 'Portfolio Tour', description: 'Visit all 6 portfolio zones.' },
  { id: 'orb-hunter', title: 'Orb Hunter', description: 'Collect 6 glowing orbs or discs.' },
  { id: 'master-collector', title: 'Master Collector', description: 'Collect all 12 orbs or discs.' },
  { id: 'speed-demon', title: 'Speed Demon', description: 'Finish a 6-gate time-trial race.' },
  { id: 'letter-wrecker', title: 'Letter Wrecker', description: 'Knock into the TAMOJIT monoliths.' },
];

interface PersistedProgress {
  collectedIds: string[];
  bestTimes: Partial<Record<ThemeMode, number>>;
  unlockedAchievements: string[];
}

export interface GameToastMessage {
  id: number;
  title: string;
  subtitle?: string;
}

interface GameState {
  collectedIds: string[];
  bestTimes: Partial<Record<ThemeMode, number>>;
  unlockedAchievements: string[];
  achievementsOpen: boolean;
  raceActive: boolean;
  raceTheme: ThemeMode | null;
  raceStartAt: number | null;
  raceCheckpoint: number; // 0..TOTAL_CHECKPOINTS - 1
  toast: GameToastMessage | null;
  hydrateProgress: () => void;
  collectItem: (id: string) => boolean;
  unlockAchievement: (id: string) => boolean;
  setAchievementsOpen: (open: boolean) => void;
  startRace: (theme: ThemeMode, nowMs?: number) => void;
  advanceCheckpoint: (index: number, theme: ThemeMode, nowMs?: number) => {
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

function readPersisted(): PersistedProgress {
  if (typeof window === 'undefined') {
    return { collectedIds: [], bestTimes: {}, unlockedAchievements: [] };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { collectedIds: [], bestTimes: {}, unlockedAchievements: [] };
    const parsed = JSON.parse(raw) as Partial<PersistedProgress>;
    return {
      collectedIds: Array.isArray(parsed.collectedIds) ? parsed.collectedIds : [],
      bestTimes: parsed.bestTimes && typeof parsed.bestTimes === 'object' ? parsed.bestTimes : {},
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
        ? parsed.unlockedAchievements
        : [],
    };
  } catch {
    return { collectedIds: [], bestTimes: {}, unlockedAchievements: [] };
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

export const useGameStore = create<GameState>((set, get) => ({
  collectedIds: [],
  bestTimes: {},
  unlockedAchievements: [],
  achievementsOpen: false,
  raceActive: false,
  raceTheme: null,
  raceStartAt: null,
  raceCheckpoint: 0,
  toast: null,

  hydrateProgress: () => {
    const saved = readPersisted();
    set({
      collectedIds: saved.collectedIds,
      bestTimes: saved.bestTimes,
      unlockedAchievements: saved.unlockedAchievements,
    });
  },

  unlockAchievement: (id) => {
    const state = get();
    if (state.unlockedAchievements.includes(id)) return false;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return false;
    const next = [...state.unlockedAchievements, id];
    writePersisted({
      collectedIds: state.collectedIds,
      bestTimes: state.bestTimes,
      unlockedAchievements: next,
    });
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
    writePersisted({
      collectedIds: next,
      bestTimes: state.bestTimes,
      unlockedAchievements: state.unlockedAchievements,
    });
    set({
      collectedIds: next,
      toast: {
        id: (state.toast?.id ?? 0) + 1,
        title: `Orb Collected (${next.length}/${TOTAL_COLLECTIBLES})`,
        subtitle:
          next.length === TOTAL_COLLECTIBLES
            ? 'All valley & grid artifacts discovered!'
            : 'Keep exploring to find them all',
      },
    });
    if (next.length >= 6) get().unlockAchievement('orb-hunter');
    if (next.length >= TOTAL_COLLECTIBLES) get().unlockAchievement('master-collector');
    return true;
  },

  startRace: (theme, nowMs = Date.now()) =>
    set((state) => ({
      raceActive: true,
      raceTheme: theme,
      raceStartAt: nowMs,
      raceCheckpoint: 1,
      toast: {
        id: (state.toast?.id ?? 0) + 1,
        title: 'Time Trial Started!',
        subtitle: `Hit all ${TOTAL_CHECKPOINTS} checkpoints`,
      },
    })),

  advanceCheckpoint: (index, theme, nowMs = Date.now()) => {
    const state = get();
    if (!state.raceActive) {
      if (index === 0) {
        get().startRace(theme, nowMs);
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
    const prevBest = state.bestTimes[theme];
    const isBest = prevBest === undefined || elapsed < prevBest;
    const nextBestTimes = isBest ? { ...state.bestTimes, [theme]: elapsed } : state.bestTimes;
    writePersisted({
      collectedIds: state.collectedIds,
      bestTimes: nextBestTimes,
      unlockedAchievements: state.unlockedAchievements,
    });

    set({
      raceActive: false,
      raceTheme: null,
      raceStartAt: null,
      raceCheckpoint: 0,
      bestTimes: nextBestTimes,
      toast: {
        id: (state.toast?.id ?? 0) + 1,
        title: isBest ? 'New Best Time!' : 'Race Finished!',
        subtitle: `${(elapsed / 1000).toFixed(2)}s (${theme.toUpperCase()})`,
      },
    });
    get().unlockAchievement('speed-demon');
    return { advanced: true, finished: true, timeMs: elapsed, isBest };
  },

  cancelRace: () =>
    set({
      raceActive: false,
      raceTheme: null,
      raceStartAt: null,
      raceCheckpoint: 0,
    }),

  showToast: (title, subtitle) =>
    set((state) => ({
      toast: { id: (state.toast?.id ?? 0) + 1, title, subtitle },
    })),

  clearToast: () => set({ toast: null }),

  resetProgress: () => {
    writePersisted({ collectedIds: [], bestTimes: {}, unlockedAchievements: [] });
    set({
      collectedIds: [],
      bestTimes: {},
      unlockedAchievements: [],
      achievementsOpen: false,
      raceActive: false,
      raceTheme: null,
      raceStartAt: null,
      raceCheckpoint: 0,
      toast: null,
    });
  },
}));
