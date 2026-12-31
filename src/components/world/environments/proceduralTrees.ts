import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface FractalTreeTip {
  position: THREE.Vector3;
  direction: THREE.Vector3;
  scale: number;
}

export interface FractalTreeVariant {
  seed: number;
  wood: THREE.BufferGeometry;
  canopy: THREE.BufferGeometry;
  tips: FractalTreeTip[];
}

/** Deterministic PRNG (Mulberry32) so tree variants are reproducible across reloads. */
function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paintVertexColor(geo: THREE.BufferGeometry, color: THREE.Color): void {
  const count = geo.attributes.position.count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

function toNonIndexedSafe(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = geo.index ? geo.toNonIndexed() : geo;
  if (out !== geo) geo.dispose();
  if (!out.attributes.normal) out.computeVertexNormals();
  return out;
}

/**
 * Generates a single seeded recursive fractal tree (depth 4–5).
 * Merges all branch cylinders into one `wood` BufferGeometry and all terminal
 * foliage clusters into one `canopy` BufferGeometry for efficient instancing.
 */
export function createFractalTreeVariant(
  seed: number,
  maxDepth = 4
): FractalTreeVariant {
  const rng = createRng(seed);
  const branchGeos: THREE.BufferGeometry[] = [];
  const canopyGeos: THREE.BufferGeometry[] = [];
  const tips: FractalTreeTip[] = [];

  const up = new THREE.Vector3(0, 1, 0);
  const barkBase = new THREE.Color('#4d3423');
  const barkUpper = new THREE.Color('#6f4d35');
  const tempColor = new THREE.Color();
  const leafPalette = ['#3f7a38', '#4f8f40', '#639f46', '#72ab4c'];

  function grow(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    length: number,
    radius: number,
    depth: number
  ) {
    const radialSegments = depth === 0 ? 7 : depth <= 2 ? 6 : 5;
    const topRadius = Math.max(0.05, radius * 0.68);
    const cyl = new THREE.CylinderGeometry(topRadius, radius, length, radialSegments, 1, false);
    cyl.translate(0, length / 2, 0);

    const quat = new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize());
    const mat = new THREE.Matrix4().compose(origin, quat, new THREE.Vector3(1, 1, 1));
    cyl.applyMatrix4(mat);

    const tDepth = depth / Math.max(1, maxDepth);
    tempColor.copy(barkBase).lerp(barkUpper, tDepth);
    paintVertexColor(cyl, tempColor);
    branchGeos.push(toNonIndexedSafe(cyl));

    const end = origin.clone().addScaledVector(dir, length);

    if (depth >= maxDepth) {
      tips.push({
        position: end.clone(),
        direction: dir.clone().normalize(),
        scale: 0.9 + rng() * 0.55,
      });

      // Stylized low-poly canopy lobe at branch tip (paired with alpha-masked cards in Effect #3)
      const lobeRadius = 0.85 + rng() * 0.55;
      const lobe = new THREE.IcosahedronGeometry(lobeRadius, 1);
      lobe.scale(1.18, 0.72 + rng() * 0.25, 1.12);
      lobe.translate(end.x, end.y + lobeRadius * 0.22, end.z);
      const leafCol = new THREE.Color(leafPalette[Math.floor(rng() * leafPalette.length)]);
      paintVertexColor(lobe, leafCol);
      canopyGeos.push(toNonIndexedSafe(lobe));
      return;
    }

    const childCount = depth === 0 ? 3 : depth <= 2 ? (rng() > 0.35 ? 3 : 2) : 2;
    const baseAzimuth = rng() * Math.PI * 2;

    for (let i = 0; i < childCount; i++) {
      const azimuth = baseAzimuth + (i / childCount) * Math.PI * 2 + (rng() - 0.5) * 0.55;
      const spread = 0.36 + rng() * 0.26 + depth * 0.04;

      // Build an orthonormal basis around `dir` to tilt outward naturally
      const ortho = new THREE.Vector3(Math.cos(azimuth), 0, Math.sin(azimuth));
      const axis = new THREE.Vector3().crossVectors(dir, ortho);
      if (axis.lengthSq() < 0.0001) {
        axis.set(1, 0, 0);
      } else {
        axis.normalize();
      }

      const childDir = dir
        .clone()
        .applyAxisAngle(axis, spread)
        .add(new THREE.Vector3(0, 0.14, 0))
        .normalize();

      const nextLen = length * (0.7 + rng() * 0.12);
      const nextRad = radius * 0.67;
      grow(end, childDir, nextLen, nextRad, depth + 1);
    }
  }

  const trunkLength = 2.6 + rng() * 0.7;
  const trunkRadius = 0.48 + rng() * 0.1;
  const leanX = (rng() - 0.5) * 0.12;
  const leanZ = (rng() - 0.5) * 0.12;
  grow(new THREE.Vector3(0, 0, 0), new THREE.Vector3(leanX, 1, leanZ).normalize(), trunkLength, trunkRadius, 0);

  const wood = mergeGeometries(branchGeos, false);
  const canopy = mergeGeometries(canopyGeos, false);

  for (const g of branchGeos) g.dispose();
  for (const g of canopyGeos) g.dispose();

  if (!wood || !canopy) {
    throw new Error(`Failed to merge fractal tree geometries for seed ${seed}`);
  }

  wood.computeVertexNormals();
  canopy.computeVertexNormals();

  return { seed, wood, canopy, tips };
}

/** Pre-builds 3 distinct seeded fractal tree variants once for instancing. */
export function createFractalTreeVariants(
  seeds: readonly [number, number, number] = [101, 207, 319],
  maxDepth = 4
): [FractalTreeVariant, FractalTreeVariant, FractalTreeVariant] {
  return [
    createFractalTreeVariant(seeds[0], maxDepth),
    createFractalTreeVariant(seeds[1], maxDepth),
    createFractalTreeVariant(seeds[2], maxDepth),
  ];
}
