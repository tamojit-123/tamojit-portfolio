import * as THREE from 'three';

function hash2(ix: number, iy: number, seed: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

function tileNoise2D(x: number, y: number, p: number, seed: number): number {
  const px = ((x % p) + p) % p;
  const py = ((y % p) + p) % p;
  const ix = Math.floor(px);
  const iy = Math.floor(py);
  const fx = smooth(px - ix);
  const fy = smooth(py - iy);
  const i1 = (ix + 1) % p;
  const j1 = (iy + 1) % p;
  const a = hash2(ix, iy, seed);
  const b = hash2(i1, iy, seed);
  const c = hash2(ix, j1, seed);
  const d = hash2(i1, j1, seed);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

function tileHeight(u: number, v: number, seed: number): number {
  return (
    tileNoise2D(u * 8, v * 8, 8, seed) * 0.55 +
    tileNoise2D(u * 16, v * 16, 16, seed + 19) * 0.3 +
    tileNoise2D(u * 32, v * 32, 32, seed + 37) * 0.15
  );
}

/**
 * Bakes a seamless tangent-space water ripple normal map so `Water2` requires
 * zero external texture fetches and stays 100% CSP-safe.
 */
export function createWaterNormalMap(seed: number, size = 128): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(size, size);
  const du = 1 / size;
  const strength = 2.6;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const hL = tileHeight(u - du, v, seed);
      const hR = tileHeight(u + du, v, seed);
      const hD = tileHeight(u, v - du, seed);
      const hU = tileHeight(u, v + du, seed);

      let nx = (hL - hR) * strength;
      let ny = (hD - hU) * strength;
      let nz = 1;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;

      const i = (y * size + x) * 4;
      img.data[i] = Math.round((nx * 0.5 + 0.5) * 255);
      img.data[i + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      img.data[i + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      img.data[i + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Bakes a flow map that pushes water outward from the waterfall entry point
 * (near the top/north edge of the circular pool) across the alpine basin.
 *
 * Encodes flow vector `(dx, dy)` into RG channels (`0.5` = zero flow).
 */
export function createPoolFlowMap(size = 128): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(size, size);
  // Waterfall enters near north edge (u = 0.5, v = 0.88) in circle UV space
  const srcU = 0.5;
  const srcV = 0.88;

  for (let y = 0; y < size; y++) {
    const v = 1 - y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      let dx = u - srcU;
      let dy = v - srcV;
      const dist = Math.hypot(dx, dy) || 0.001;
      dx /= dist;
      dy /= dist;

      // Stronger current near the falls, calmer near the far shoreline
      const falloff = Math.max(0.22, Math.min(1, 1.15 - dist * 0.85));
      const swirl = Math.sin(dist * 10) * 0.14;
      const fx = (dx - dy * swirl) * falloff;
      const fy = (dy + dx * swirl) * falloff;

      const i = (y * size + x) * 4;
      img.data[i] = Math.min(255, Math.max(0, Math.round((fx * 0.5 + 0.5) * 255)));
      img.data[i + 1] = Math.min(255, Math.max(0, Math.round((fy * 0.5 + 0.5) * 255)));
      img.data[i + 2] = 0;
      img.data[i + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
