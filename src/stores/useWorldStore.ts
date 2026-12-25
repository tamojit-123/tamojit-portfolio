import { create } from 'zustand';

export interface MobileInput {
  forward: number;
  turn: number;
}

interface WorldState {
  activeZone: string | null;
  openPanel: string | null;
  visitedZones: string[];
  mobileInput: MobileInput;
  soundEnabled: boolean;
  setActiveZone: (zone: string | null) => void;
  setOpenPanel: (panel: string | null) => void;
  markZoneVisited: (zone: string) => void;
  setMobileInput: (input: Partial<MobileInput>) => void;
  resetMobileInput: () => void;
  toggleSound: () => void;
  setSoundEnabled: (enabled: boolean) => void;
  resetWorld: () => void;
}

export const useWorldStore = create<WorldState>((set) => ({
  activeZone: null,
  openPanel: null,
  visitedZones: [],
  mobileInput: { forward: 0, turn: 0 },
  soundEnabled: false,

  setActiveZone: (zone) => set({ activeZone: zone }),

  setOpenPanel: (panel) => set({ openPanel: panel }),

  markZoneVisited: (zone) =>
    set((state) =>
      state.visitedZones.includes(zone)
        ? state
        : { visitedZones: [...state.visitedZones, zone] }
    ),

  setMobileInput: (input) =>
    set((state) => ({
      mobileInput: {
        forward: input.forward ?? state.mobileInput.forward,
        turn: input.turn ?? state.mobileInput.turn,
      },
    })),

  resetMobileInput: () => set({ mobileInput: { forward: 0, turn: 0 } }),

  toggleSound: () => set((state) => ({ soundEnabled: !state.soundEnabled })),

  setSoundEnabled: (enabled) => set({ soundEnabled: enabled }),

  resetWorld: () =>
    set({
      activeZone: null,
      openPanel: null,
      visitedZones: [],
      mobileInput: { forward: 0, turn: 0 },
      soundEnabled: false,
    }),
}));
