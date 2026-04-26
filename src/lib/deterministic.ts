export function deterministicUnit(seed: number) {
  const value = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return value - Math.floor(value);
}

export function deterministicRange(seed: number, min: number, max: number) {
  return min + deterministicUnit(seed) * (max - min);
}
