import { create } from 'zustand';

export type Theme = 'nature' | 'tron';

export interface TransitionOrigin {
  x: number;
  y: number;
}

export const THEME_STORAGE_KEY = 'portfolio-theme';
export const THEME_TRANSITION_MS = 800;
export const DEFAULT_THEME: Theme = 'tron';

function isValidTheme(value: unknown): value is Theme {
  return value === 'nature' || value === 'tron';
}

function getDefaultOrigin(): TransitionOrigin {
  if (typeof window === 'undefined') {
    return { x: 0, y: 0 };
  }
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function persistTheme(theme: Theme) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

interface ThemeState {
  theme: Theme;
  hydrated: boolean;
  isTransitioning: boolean;
  targetTheme: Theme | null;
  transitionOrigin: TransitionOrigin;
  originResolver: (() => TransitionOrigin | null) | null;
  hydrateTheme: () => void;
  setTheme: (next: Theme, origin?: TransitionOrigin) => void;
  toggleTheme: (origin?: TransitionOrigin) => void;
  setOriginResolver: (resolver: (() => TransitionOrigin | null) | null) => void;
  completeThemeSwap: () => void;
  endTransition: () => void;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: DEFAULT_THEME,
  hydrated: false,
  isTransitioning: false,
  targetTheme: null,
  transitionOrigin: { x: 0, y: 0 },
  originResolver: null,

  hydrateTheme: () => {
    if (typeof window === 'undefined') return;
    let nextTheme: Theme = DEFAULT_THEME;
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (isValidTheme(saved)) {
        nextTheme = saved;
      }
    } catch {
      nextTheme = DEFAULT_THEME;
    }
    set({ theme: nextTheme, hydrated: true });
  },

  setTheme: (next, origin) => {
    const state = get();
    if (state.isTransitioning || state.theme === next) return;

    if (prefersReducedMotion()) {
      persistTheme(next);
      set({ theme: next, isTransitioning: false, targetTheme: null });
      return;
    }

    const resolvedOrigin = origin ?? state.originResolver?.() ?? getDefaultOrigin();

    set({
      isTransitioning: true,
      targetTheme: next,
      transitionOrigin: resolvedOrigin,
    });
  },

  toggleTheme: (origin) => {
    const next: Theme = get().theme === 'nature' ? 'tron' : 'nature';
    get().setTheme(next, origin);
  },

  setOriginResolver: (resolver) => {
    set({ originResolver: resolver });
  },

  completeThemeSwap: () => {
    const { targetTheme } = get();
    if (!targetTheme) return;
    persistTheme(targetTheme);
    set({ theme: targetTheme });
  },

  endTransition: () => {
    set({ isTransitioning: false, targetTheme: null });
  },
}));
