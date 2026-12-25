/**
 * Shared high-frequency mutable telemetry updated in useFrame without
 * triggering React re-renders (used by AudioManager for physics-linked sound).
 */
export const WATER_LEVEL = -2.4;

export const worldLiveState = {
  speed: 0,
  boosting: false,
  grounded: true,
  jumpCounter: 0,
  inWater: false,
  waterEntryCounter: 0,
  waterEntrySpeed: 0,
  boostPadCounter: 0,
  boostPadActiveUntil: 0,
  collectCounter: 0,
  checkpointCounter: 0,
  playerX: 0,
  playerZ: 0,
  dayNightFactor: 0, // 0 = bright day, 0.5 = dusk, 1 = night
};
