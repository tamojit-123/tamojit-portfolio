import { describe, expect, it } from 'vitest';
import { createDisplacedCliffGeometry } from '@/components/world/environments/proceduralCliff';

describe('createDisplacedCliffGeometry', () => {
  it('produces deterministic displaced vertices with normals and vertex colors', () => {
    const a = createDisplacedCliffGeometry(5, 2, { seed: 7, flattenTop: true });
    const b = createDisplacedCliffGeometry(5, 2, { seed: 7, flattenTop: true });

    const posA = a.attributes.position;
    const posB = b.attributes.position;
    expect(posA.count).toBeGreaterThan(200);
    expect(posA.count).toBe(posB.count);
    expect(a.attributes.normal).toBeDefined();
    expect(a.attributes.color).toBeDefined();

    // Identical seeds yield identical vertex positions
    for (let i = 0; i < posA.count; i++) {
      expect(posA.getX(i)).toBeCloseTo(posB.getX(i), 5);
      expect(posA.getY(i)).toBeCloseTo(posB.getY(i), 5);
      expect(posA.getZ(i)).toBeCloseTo(posB.getZ(i), 5);
    }

    // Displacement must vary vertex radii rather than leaving a uniform sphere
    const radii = new Set<number>();
    for (let i = 0; i < posA.count; i++) {
      const r = Math.hypot(posA.getX(i), posA.getY(i), posA.getZ(i));
      radii.add(Math.round(r * 100));
    }
    expect(radii.size).toBeGreaterThan(10);

    a.dispose();
    b.dispose();
  });
});
