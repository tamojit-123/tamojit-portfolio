import { describe, expect, it } from 'vitest';
import { deterministicRange, deterministicUnit } from '@/lib/deterministic';

describe('deterministic helpers', () => {
  it('returns the same value for the same seed', () => {
    expect(deterministicUnit(42)).toBe(deterministicUnit(42));
    expect(deterministicRange(7, -10, 10)).toBe(deterministicRange(7, -10, 10));
  });

  it('keeps deterministicUnit within [0, 1)', () => {
    for (let seed = 0; seed < 100; seed++) {
      const value = deterministicUnit(seed);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('keeps deterministicRange within [min, max]', () => {
    for (let seed = 0; seed < 100; seed++) {
      const value = deterministicRange(seed, 4, 6);
      expect(value).toBeGreaterThanOrEqual(4);
      expect(value).toBeLessThanOrEqual(6);
    }
  });
});
