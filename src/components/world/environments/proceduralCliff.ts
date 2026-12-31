import * as THREE from 'three';

export interface CliffDisplacementOptions {
  seed?: number;
  amp?: number;
  crackAmp?: number;
  freq?: number;
  squashX?: number;
  squashY?: number;
  squashZ?: number;
  flattenTop?: boolean;
  mossStrength?: number;
}

function hash3(x: number, y: number, z: number, seed: number): number {
  let n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 19.19) * 43758.5453123;
  n -= Math.floor(n);
  return n;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

/** Deterministic 3D value noise in [0, 1]. */
export function valueNoise3D(x: number, y: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = smooth(x - ix);
  const fy = smooth(y - iy);
  const fz = smooth(z - iz);

  const n000 = hash3(ix, iy, iz, seed);
  const n100 = hash3(ix + 1, iy, iz, seed);
  const n010 = hash3(ix, iy + 1, iz, seed);
  const n110 = hash3(ix + 1, iy + 1, iz, seed);
  const n001 = hash3(ix, iy, iz + 1, seed);
  const n101 = hash3(ix + 1, iy, iz + 1, seed);
  const n011 = hash3(ix, iy + 1, iz + 1, seed);
  const n111 = hash3(ix + 1, iy + 1, iz + 1, seed);

  const nx00 = lerp(n000, n100, fx);
  const nx10 = lerp(n010, n110, fx);
  const nx01 = lerp(n001, n101, fx);
  const nx11 = lerp(n011, n111, fx);

  const nxy0 = lerp(nx00, nx10, fy);
  const nxy1 = lerp(nx01, nx11, fy);

  return lerp(nxy0, nxy1, fz);
}

/** 3-octave fractal Brownian motion in [-1, 1]. */
function fbm3D(x: number, y: number, z: number, seed: number): number {
  let sum = 0;
  let amp = 0.55;
  let freq = 1;
  for (let i = 0; i < 3; i++) {
    sum += (valueNoise3D(x * freq, y * freq, z * freq, seed + i * 7.3) * 2 - 1) * amp;
    freq *= 2.05;
    amp *= 0.48;
  }
  return sum;
}

/**
 * Generates a subdivided cracked-rock cliff mesh using a deterministic height map
 * (fBm + ridged rock fractures), recomputes normals, and bakes subtle slate/moss
 * vertex colors matching the stylized low-poly golden-hour palette.
 */
export function createDisplacedCliffGeometry(
  radius: number,
  detail = 3,
  options: CliffDisplacementOptions = {}
): THREE.BufferGeometry {
  const {
    seed = 1,
    amp = 0.24,
    crackAmp = 0.14,
    freq = 0.48,
    squashX = 1,
    squashY = 1,
    squashZ = 1,
    flattenTop = false,
    mossStrength = 0.7,
  } = options;

  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const count = pos.count;
  const colors = new Float32Array(count * 3);

  const rockDark = new THREE.Color('#3f4844');
  const rockMid = new THREE.Color('#6b7268');
  const rockWarm = new THREE.Color('#8a8371');
  const mossColor = new THREE.Color('#4f7344');
  const tempColor = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const ox = pos.getX(i);
    const oy = pos.getY(i);
    const oz = pos.getZ(i);

    const len = Math.hypot(ox, oy, oz) || 1;
    const ny = oy / len;

    // Stratified rock layers + fBm boulders + sharp ridged cracks
    const sx = ox * freq;
    const sy = oy * freq * 1.35;
    const sz = oz * freq;

    const baseNoise = fbm3D(sx, sy, sz, seed);
    const strata = Math.sin(oy * 1.4 + baseNoise * 2.2) * 0.06;
    const ridgeRaw = valueNoise3D(sx * 1.7 + 4.1, sy * 1.2, sz * 1.7 - 2.3, seed + 41);
    const crack = 1 - Math.abs(ridgeRaw * 2 - 1); // peaks along fracture lines
    const crackDepth = Math.pow(crack, 3.0);

    let scale = 1 + baseNoise * amp + strata - crackDepth * crackAmp;

    // Gentle flattening so cliff reads like a rock shelf/ledge
    if (flattenTop && ny > 0.52) {
      const t = (ny - 0.52) / 0.48;
      scale *= 1 - t * 0.22;
    }

    const dx = ox * scale * squashX;
    const dy = oy * scale * squashY;
    const dz = oz * scale * squashZ;
    pos.setXYZ(i, dx, dy, dz);

    // Subtle vertex coloring: dark inside fractures, warm granite highlights,
    // plus moss growing on upward-facing ledges and damp lower spray zones.
    tempColor.copy(rockMid).lerp(rockWarm, Math.max(0, baseNoise * 0.7 + 0.25));
    tempColor.lerp(rockDark, Math.min(1, crackDepth * 0.85));
    if (mossStrength > 0) {
      const upwardMoss = ny > 0.38 ? Math.min(1, ((ny - 0.38) / 0.45) * mossStrength) : 0;
      const dampBaseMoss = ny < -0.15 && ny > -0.82 ? Math.min(0.65, (-ny - 0.15) * mossStrength * 0.9) : 0;
      const mossT = Math.max(upwardMoss, dampBaseMoss);
      if (mossT > 0) {
        tempColor.lerp(mossColor, mossT * (0.65 + baseNoise * 0.25));
      }
    }

    colors[i * 3] = tempColor.r;
    colors[i * 3 + 1] = tempColor.g;
    colors[i * 3 + 2] = tempColor.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}
