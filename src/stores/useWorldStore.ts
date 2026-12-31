import { create } from 'zustand';

export type DayPhase = 'day' | 'dusk' | 'night' | 'auto';
export type QualityLevel = 'high' | 'medium' | 'low';

export interface MobileInput {
  forward: number;
  turn: number;
  boost: boolean;
  jump: boolean;
}

export interface CollisionEvent {
  id: number;
  intensity: number; // 0.1 to 1.0
}

export interface TeleportTarget {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

interface WorldState {
  activeZone: string | null;
  openPanel: string | null;
  visitedZones: string[];
  mobileInput: MobileInput;
  soundEnabled: boolean;
  lastCollision: CollisionEvent | null;
  teleportZoneId: string | null;
  teleportTarget: TeleportTarget | null;
  introActive: boolean;
  dayPhase: DayPhase;
  quality: QualityLevel;
  qualityAuto: boolean;
  setActiveZone: (zone: string | null) => void;
  setOpenPanel: (panel: string | null) => void;
  markZoneVisited: (zone: string) => void;
  setMobileInput: (input: Partial<MobileInput>) => void;
  resetMobileInput: () => void;
  toggleSound: () => void;
  setSoundEnabled: (enabled: boolean) => void;
  triggerCollision: (intensity: number) => void;
  requestTeleport: (zoneId: string) => void;
  executeTeleport: (target: TeleportTarget) => void;
  clearTeleportTarget: () => void;
  finishTeleport: () => void;
  setIntroActive: (active: boolean) => void;
  setDayPhase: (phase: DayPhase) => void;
  cycleDayPhase: () => void;
  setQuality: (quality: QualityLevel, manual?: boolean) => void;
  setQualityAuto: (auto: boolean) => void;
  resetWorld: () => void;
}

const DAY_PHASE_ORDER: DayPhase[] = ['day', 'dusk', 'night', 'auto'];

export const useWorldStore = create<WorldState>((set) => ({
  activeZone: null,
  openPanel: null,
  visitedZones: [],
  mobileInput: { forward: 0, turn: 0, boost: false, jump: false },
  soundEnabled: false,
  lastCollision: null,
  teleportZoneId: null,
  teleportTarget: null,
  introActive: false,
  dayPhase: 'day',
  quality: 'high',
  qualityAuto: true,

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
        boost: input.boost ?? state.mobileInput.boost,
        jump: input.jump ?? state.mobileInput.jump,
      },
    })),

  resetMobileInput: () => set({ mobileInput: { forward: 0, turn: 0, boost: false, jump: false } }),

  toggleSound: () => set((state) => ({ soundEnabled: !state.soundEnabled })),

  setSoundEnabled: (enabled) => set({ soundEnabled: enabled }),

  triggerCollision: (intensity) =>
    set((state) => ({
      lastCollision: {
        id: (state.lastCollision?.id ?? 0) + 1,
        intensity: Math.max(0.1, Math.min(1, intensity)),
      },
    })),

  requestTeleport: (zoneId) => set({ teleportZoneId: zoneId, openPanel: null }),

  executeTeleport: (target) => set({ teleportTarget: target }),

  clearTeleportTarget: () => set({ teleportTarget: null }),

  finishTeleport: () => set({ teleportZoneId: null }),

  setIntroActive: (active) => set({ introActive: active }),

  setDayPhase: (phase) => set({ dayPhase: phase }),

  setQuality: (quality, manual = false) =>
    set({ quality, qualityAuto: manual ? false : true }),

  setQualityAuto: (auto) => set({ qualityAuto: auto }),

  cycleDayPhase: () =>
    set((state) => {
      const idx = DAY_PHASE_ORDER.indexOf(state.dayPhase);
      return { dayPhase: DAY_PHASE_ORDER[(idx + 1) % DAY_PHASE_ORDER.length] };
    }),

  resetWorld: () =>
    set({
      activeZone: null,
      openPanel: null,
      visitedZones: [],
      mobileInput: { forward: 0, turn: 0, boost: false, jump: false },
      soundEnabled: false,
      lastCollision: null,
      teleportZoneId: null,
      teleportTarget: null,
      introActive: false,
      dayPhase: 'day',
      quality: 'high',
      qualityAuto: true,
    }),
}));
