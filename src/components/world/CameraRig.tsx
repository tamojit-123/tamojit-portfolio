'use client';

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useWorldStore } from '@/stores/useWorldStore';
import { getTerrainHeight } from './terrainHeight';
import {
  CAMERA_BASE_FOV,
  CAMERA_DISTANCE,
  CAMERA_HEIGHT,
  CAMERA_LOOK_Y,
} from './vehicles/vehicleMetrics';

interface CameraRigProps {
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  playerYawRef: React.MutableRefObject<number>;
  playerSpeedRef: React.MutableRefObject<number>;
}

const BASE_FOV = CAMERA_BASE_FOV;
const MAX_FOV = 66;
const INTRO_DURATION = 3.0;

export default function CameraRig({
  playerPosRef,
  playerYawRef,
  playerSpeedRef,
}: CameraRigProps) {
  const { gl } = useThree();
  const desiredPos = useRef(new THREE.Vector3(0, CAMERA_HEIGHT, CAMERA_DISTANCE));
  const lookTarget = useRef(new THREE.Vector3(0, CAMERA_LOOK_Y, 0));
  const desiredLook = useRef(new THREE.Vector3(0, CAMERA_LOOK_Y, 0));

  // Orbit drag offsets (radians)
  const orbitYawRef = useRef(0);
  const orbitPitchRef = useRef(0);
  const draggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const lastDragAtRef = useRef(0);
  const introElapsedRef = useRef(0);

  useEffect(() => {
    const dom = gl.domElement;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      draggingRef.current = true;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
      if (useWorldStore.getState().introActive) {
        useWorldStore.getState().setIntroActive(false);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
      lastDragAtRef.current = performance.now();

      orbitYawRef.current -= dx * 0.0055;
      orbitPitchRef.current = Math.max(-0.28, Math.min(0.65, orbitPitchRef.current + dy * 0.0045));
    };

    const onPointerUp = () => {
      draggingRef.current = false;
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [gl]);

  useFrame((state, delta) => {
    const cam = state.camera;
    const dt = Math.min(delta, 0.05);
    const introActive = useWorldStore.getState().introActive;
    const target = playerPosRef.current;

    if (introActive) {
      introElapsedRef.current += dt;
      const t = Math.min(1, introElapsedRef.current / INTRO_DURATION);
      const ease = 1 - Math.pow(1 - t, 3);
      const angle = (1 - ease) * Math.PI * 0.65;
      const radius = 58 * (1 - ease) + CAMERA_DISTANCE * ease;
      const height = 28 * (1 - ease) + CAMERA_HEIGHT * ease;

      cam.position.set(
        target.x + Math.sin(angle) * radius,
        target.y + height,
        target.z + Math.cos(angle) * radius
      );
      cam.lookAt(target.x, target.y + 1.6, target.z);

      if (t >= 1) {
        useWorldStore.getState().setIntroActive(false);
      }
      return;
    }

    // Gentle auto-recenter orbit when driving forward and not dragging
    const idleMs = performance.now() - lastDragAtRef.current;
    if (!draggingRef.current && idleMs > 1400 && playerSpeedRef.current > 2.0) {
      const recenter = Math.min(1, dt * 1.8);
      orbitYawRef.current *= 1 - recenter;
      orbitPitchRef.current *= 1 - recenter;
    }

    const smoothing = 1 - Math.exp(-6.0 * dt);
    const yaw = playerYawRef.current + orbitYawRef.current;
    const height = CAMERA_HEIGHT + orbitPitchRef.current * 8.5;
    const dist = CAMERA_DISTANCE * Math.cos(orbitPitchRef.current * 0.45);

    desiredPos.current.set(
      target.x + Math.sin(yaw) * dist,
      target.y + height,
      target.z + Math.cos(yaw) * dist
    );

    // Prevent camera from clipping below rolling hills
    const groundAtCam = getTerrainHeight(desiredPos.current.x, desiredPos.current.z);
    if (desiredPos.current.y < groundAtCam + 1.8) {
      desiredPos.current.y = groundAtCam + 1.8;
    }

    cam.position.lerp(desiredPos.current, smoothing);

    desiredLook.current.set(
      target.x - Math.sin(playerYawRef.current) * 3.0,
      target.y + CAMERA_LOOK_Y,
      target.z - Math.cos(playerYawRef.current) * 3.0
    );
    lookTarget.current.lerp(desiredLook.current, smoothing);
    cam.lookAt(lookTarget.current);

    // Dynamic speed-reactive FOV
    if (cam instanceof THREE.PerspectiveCamera) {
      const speedNorm = Math.min(1, playerSpeedRef.current / 31);
      const targetFov = BASE_FOV + speedNorm * (MAX_FOV - BASE_FOV);
      if (Math.abs(cam.fov - targetFov) > 0.05) {
        cam.fov += (targetFov - cam.fov) * Math.min(1, dt * 5);
        cam.updateProjectionMatrix();
      }
    }
  });

  return null;
}
