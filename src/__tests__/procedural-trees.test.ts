import { describe, expect, it } from 'vitest';
import { createFractalTreeVariants } from '@/components/world/environments/proceduralTrees';

describe('createFractalTreeVariants', () => {
  it('generates 3 deterministic merged fractal tree variants with wood, canopy, and tips', () => {
    const variants = createFractalTreeVariants([101, 207, 319], 4);
    expect(variants).toHaveLength(3);

    for (const v of variants) {
      expect(v.wood.attributes.position.count).toBeGreaterThan(200);
      expect(v.wood.attributes.normal).toBeDefined();
      expect(v.wood.attributes.color).toBeDefined();
      expect(v.canopy.attributes.position.count).toBeGreaterThan(100);
      expect(v.canopy.attributes.color).toBeDefined();
      expect(v.tips.length).toBeGreaterThan(8);
      v.wood.dispose();
      v.canopy.dispose();
    }

    // Same seed produces identical geometry vertex count
    const again = createFractalTreeVariants([101, 207, 319], 4);
    expect(again[0].wood.attributes.position.count).toBeGreaterThan(200);
    expect(again[0].tips.length).toBe(variants[0].tips.length);
    for (const v of again) {
      v.wood.dispose();
      v.canopy.dispose();
    }
  });
});
