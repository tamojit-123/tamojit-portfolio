/**
 * Shared high-frequency mutable telemetry updated in useFrame without
 * triggering React re-renders (used by AudioManager for physics-linked sound).
 */
export const worldLiveState = {
  speed: 0,
  boosting: false,
  grounded: true,
  jumpCounter: 0,
};
