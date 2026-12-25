import { create } from 'zustand';
import type { Theme as ThemeMode } from './useThemeStore';

export const TOTAL_COLLECTIBLES = 12;
export const TOTAL_CHECKPOINTS = 6;
const STORAGE_KEY = 'tamojit-world-progress-v1';

interface PersistedProgress {
  collectedIds: string[];
  bestTimes: Partial<Record<ThemeMode, number>>;
}

export interface GameToastMessage {
  id: number;
  title: string;
  subtitle?: string;
}

interface GameState {
  collectedIds: string[];
  bestTimes: Partial<Record<ThemeMode, number>>;
  raceActive: boolean;
  raceTheme: ThemeMode | null;
  raceStartAt: number | null;
  raceCheckpoint: number; // 0..TOTAL_CHECKPOINTS - 1
  toast: GameToastMessage | null;
  hydrateProgress: () => void;
  collectItem: (id: string) => boolean;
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
    return { collectedIds: [], bestTimes: {} };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { collectedIds: [], bestTimes: {} };
    const parsed = JSON.parse(raw) as Partial<PersistedProgress>;
    return {
      collectedIds: Array.isArray(parsed.collectedIds) ? parsed.collectedIds : [],
      bestTimes: parsed.bestTimes && typeof parsed.bestTimes === 'object' ? parsed.bestTimes : {},
    };
  } catch {
    return { collectedIds: [], bestTimes: {} };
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
  raceActive: false,
  raceTheme: null,
  raceStartAt: null,
  raceCheckpoint: 0,
  toast: null,

  hydrateProgress: () => {
    const saved = readPersisted();
    set({ collectedIds: saved.collectedIds, bestTimes: saved.bestTimes });
  },

  collectItem: (id) => {
    const state = get();
    if (state.collectedIds.includes(id)) return false;
    const next = [...state.collectedIds, id];
    writePersisted({ collectedIds: next, bestTimes: state.bestTimes });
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
    return true;
  },

  startRace: (theme, nowMs = Date.now()) =>
    set((state) => ({
      raceActive: true,
      raceTheme: theme,
      raceStartAt: nowMs,
      raceCheckpoint: 1, // Gate 0 is Start; next target is Gate 1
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

    // Finished the full loop!
    const elapsed = Math.max(100, nowMs - (state.raceStartAt ?? nowMs));
    const prevBest = state.bestTimes[theme];
    const isBest = prevBest === undefined || elapsed < prevBest;
    const nextBestTimes = isBest ? { ...state.bestTimes, [theme]: elapsed } : state.bestTimes;
    writePersisted({ collectedIds: state.collectedIds, bestTimes: nextBestTimes });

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
    writePersisted({ collectedIds: [], bestTimes: {} });
    set({
      collectedIds: [],
      bestTimes: {},
      raceActive: false,
      raceTheme: null,
      raceStartAt: null,
      raceCheckpoint: 0,
      toast: null,
    });
  },
}));
