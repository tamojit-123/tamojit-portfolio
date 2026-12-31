import * as THREE from 'three';

function makeCanvas(size = 128): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, size, size);
  return [canvas, ctx];
}

function finalizeTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Procedural alpha-cutout leaf sprig cluster texture for tree cards. */
export function createLeafClusterTexture(): THREE.CanvasTexture | null {
  const pair = makeCanvas(128);
  if (!pair) return null;
  const [canvas, ctx] = pair;

  // Thin central twig
  ctx.strokeStyle = '#5a3d27';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(64, 122);
  ctx.quadraticCurveTo(60, 72, 64, 20);
  ctx.stroke();

  const leaves: Array<[number, number, number, number, number, string]> = [
    [64, 26, 18, 10, -Math.PI / 2, '#78b853'],
    [40, 42, 22, 11, -2.4, '#5fa344'],
    [88, 42, 22, 11, -0.7, '#6db04d'],
    [32, 68, 24, 12, -2.7, '#4f8f3d'],
    [96, 68, 24, 12, -0.45, '#5ca043'],
    [44, 96, 20, 11, -2.85, '#468036'],
    [84, 96, 20, 11, -0.3, '#528f3d'],
    [64, 58, 16, 10, -Math.PI / 2, '#82c25c'],
  ];

  for (const [cx, cy, rx, ry, rot, fill] of leaves) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30, 58, 24, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.7, 0);
    ctx.lineTo(rx * 0.7, 0);
    ctx.stroke();
    ctx.restore();
  }

  return finalizeTexture(canvas);
}

/** Procedural alpha-cutout fern frond texture. */
export function createFernTexture(): THREE.CanvasTexture | null {
  const pair = makeCanvas(128);
  if (!pair) return null;
  const [canvas, ctx] = pair;

  // Central stem
  ctx.strokeStyle = '#3f6f31';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(64, 126);
  ctx.quadraticCurveTo(64, 68, 64, 12);
  ctx.stroke();

  const pairs = 8;
  for (let i = 0; i < pairs; i++) {
    const t = i / (pairs - 1);
    const y = 112 - t * 92;
    const span = (1 - t * 0.72) * 44;
    const ry = Math.max(4, (1 - t * 0.55) * 8);
    const color = i % 2 === 0 ? '#4e8f3c' : '#65a849';

    // Left leaflet
    ctx.save();
    ctx.translate(64 - span * 0.48, y - 4);
    ctx.rotate(-0.32);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, span * 0.56, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Right leaflet
    ctx.save();
    ctx.translate(64 + span * 0.48, y - 4);
    ctx.rotate(0.32);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, span * 0.56, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  return finalizeTexture(canvas);
}

/** Procedural alpha-cutout hanging cliff vine texture. */
export function createVineTexture(): THREE.CanvasTexture | null {
  const pair = makeCanvas(128);
  if (!pair) return null;
  const [canvas, ctx] = pair;

  // Main trailing stem
  ctx.strokeStyle = '#385d2d';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(64, 2);
  ctx.bezierCurveTo(50, 38, 78, 76, 62, 124);
  ctx.stroke();

  const drops = 9;
  for (let i = 0; i < drops; i++) {
    const t = i / (drops - 1);
    const x = 64 + Math.sin(t * Math.PI * 2.2) * 10;
    const y = 12 + t * 104;
    const side = i % 2 === 0 ? -1 : 1;
    const rx = Math.max(7, 15 - t * 6);
    const ry = rx * 0.68;

    ctx.save();
    ctx.translate(x + side * (rx * 0.85), y);
    ctx.rotate(side * 0.55);
    ctx.fillStyle = i % 3 === 0 ? '#6ca84b' : '#4a8538';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  return finalizeTexture(canvas);
}
