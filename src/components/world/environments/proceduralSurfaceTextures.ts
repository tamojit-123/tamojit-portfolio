import * as THREE from 'three';

export interface SurfaceTexturePair {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
}

export interface ProceduralSurfaceSet {
  wood: SurfaceTexturePair;
  bark: SurfaceTexturePair;
  moss: THREE.CanvasTexture;
  dispose: () => void;
}

function hash2(ix: number, iy: number, seed: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

/** Tileable 2D value noise in [0, 1] with period `p`. */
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

  const top = a + (b - a) * fx;
  const bot = c + (d - c) * fx;
  return top + (bot - top) * fy;
}

function tileFbm2D(u: number, v: number, basePeriod: number, seed: number): number {
  let sum = 0;
  let amp = 0.55;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < 4; i++) {
    sum += tileNoise2D(u * basePeriod * freq, v * basePeriod * freq, basePeriod * freq, seed + i * 13) * amp;
    norm += amp;
    freq *= 2;
    amp *= 0.5;
  }
  return sum / norm;
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  return [canvas, ctx];
}

function configureRepeat(
  tex: THREE.CanvasTexture,
  repeatX: number,
  repeatY: number,
  isColor: boolean
): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

/** Bakes stylized wood plank grain color + bump textures from deterministic noise. */
export function createWoodTextures(repeatX = 2, repeatY = 2): SurfaceTexturePair | null {
  const size = 256;
  const colorPair = makeCanvas(size);
  const bumpPair = makeCanvas(size);
  if (!colorPair || !bumpPair) return null;

  const [cCanvas, cCtx] = colorPair;
  const [bCanvas, bCtx] = bumpPair;
  const cImg = cCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);

  const plankCount = 4;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const plankPos = v * plankCount;
    const plankIdx = Math.floor(plankPos);
    const localV = plankPos - plankIdx;
    const seam = localV < 0.035 || localV > 0.965 ? 0 : 1;
    const plankTone = (hash2(plankIdx, 3, 19) - 0.5) * 18;

    for (let x = 0; x < size; x++) {
      const u = x / size;
      const n = tileFbm2D(u, v + plankIdx * 0.17, 6, 42);
      const grain = Math.sin((v * 28 + n * 4.5 + plankIdx * 1.9) * Math.PI) * 0.5 + 0.5;
      const shade = seam * (0.86 + grain * 0.14) * (0.9 + n * 0.18);

      const r = Math.min(255, Math.max(0, (148 + plankTone) * shade));
      const g = Math.min(255, Math.max(0, (101 + plankTone * 0.7) * shade));
      const b = Math.min(255, Math.max(0, (66 + plankTone * 0.45) * shade));
      const h = Math.min(255, Math.max(0, seam * (110 + grain * 90 + n * 55)));

      const i = (y * size + x) * 4;
      cImg.data[i] = r;
      cImg.data[i + 1] = g;
      cImg.data[i + 2] = b;
      cImg.data[i + 3] = 255;

      bImg.data[i] = h;
      bImg.data[i + 1] = h;
      bImg.data[i + 2] = h;
      bImg.data[i + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const map = configureRepeat(new THREE.CanvasTexture(cCanvas), repeatX, repeatY, true);
  const bumpMap = configureRepeat(new THREE.CanvasTexture(bCanvas), repeatX, repeatY, false);

  return {
    map,
    bumpMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
    },
  };
}

/** Bakes stylized vertical tree bark ridge color + bump textures from deterministic noise. */
export function createBarkTextures(repeatX = 1, repeatY = 2): SurfaceTexturePair | null {
  const size = 256;
  const colorPair = makeCanvas(size);
  const bumpPair = makeCanvas(size);
  if (!colorPair || !bumpPair) return null;

  const [cCanvas, cCtx] = colorPair;
  const [bCanvas, bCtx] = bumpPair;
  const cImg = cCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const warp = tileFbm2D(u, v * 0.5, 4, 71);
      const ridge = Math.sin((u * 14 + warp * 2.4) * Math.PI * 2) * 0.5 + 0.5;
      const detail = tileFbm2D(u, v, 8, 97);
      const height = ridge * 0.65 + detail * 0.35;

      // Subtle damp green tint tucked into the deepest bark crevices
      const dampCrevice = Math.max(0, 0.38 - height) * 0.9;
      const r = Math.min(255, Math.max(0, 74 + height * 58 - dampCrevice * 28));
      const g = Math.min(255, Math.max(0, 52 + height * 40 + dampCrevice * 18));
      const b = Math.min(255, Math.max(0, 36 + height * 26 - dampCrevice * 10));
      const h = Math.min(255, Math.max(0, height * 255));

      const i = (y * size + x) * 4;
      cImg.data[i] = r;
      cImg.data[i + 1] = g;
      cImg.data[i + 2] = b;
      cImg.data[i + 3] = 255;

      bImg.data[i] = h;
      bImg.data[i + 1] = h;
      bImg.data[i + 2] = h;
      bImg.data[i + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const map = configureRepeat(new THREE.CanvasTexture(cCanvas), repeatX, repeatY, true);
  const bumpMap = configureRepeat(new THREE.CanvasTexture(bCanvas), repeatX, repeatY, false);

  return {
    map,
    bumpMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
    },
  };
}

/** Bakes soft velvety moss texture for upward-facing and damp rock/wood ledges. */
export function createMossTexture(repeatX = 2, repeatY = 2): THREE.CanvasTexture | null {
  const size = 256;
  const pair = makeCanvas(size);
  if (!pair) return null;

  const [canvas, ctx] = pair;
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const n = tileFbm2D(u, v, 8, 131);
      const speck = tileNoise2D(u * 24, v * 24, 24, 157);
      const val = n * 0.72 + speck * 0.28;

      const r = Math.min(255, Math.max(0, 56 + val * 44));
      const g = Math.min(255, Math.max(0, 96 + val * 58));
      const b = Math.min(255, Math.max(0, 44 + val * 26));

      const i = (y * size + x) * 4;
      img.data[i] = r;
      img.data[i + 1] = g;
      img.data[i + 2] = b;
      img.data[i + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return configureRepeat(new THREE.CanvasTexture(canvas), repeatX, repeatY, true);
}

/** Convenience helper to bake the full procedural surface set once at component load. */
export function createProceduralSurfaceSet(): ProceduralSurfaceSet | null {
  const wood = createWoodTextures(2, 2);
  const bark = createBarkTextures(1, 2);
  const moss = createMossTexture(2, 2);
  if (!wood || !bark || !moss) {
    wood?.dispose();
    bark?.dispose();
    moss?.dispose();
    return null;
  }
  return {
    wood,
    bark,
    moss,
    dispose: () => {
      wood.dispose();
      bark.dispose();
      moss.dispose();
    },
  };
}
