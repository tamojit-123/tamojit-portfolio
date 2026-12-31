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
const MIN_CAMERA_DIST = 2.6;
const OCCLUDER_PADDING = 0.65;

export default function CameraRig({
  playerPosRef,
  playerYawRef,
  playerSpeedRef,
}: CameraRigProps) {
  const { gl, scene } = useThree();
  const desiredPos = useRef(new THREE.Vector3(0, CAMERA_HEIGHT, CAMERA_DISTANCE));
  const lookTarget = useRef(new THREE.Vector3(0, CAMERA_LOOK_Y, 0));
  const desiredLook = useRef(new THREE.Vector3(0, CAMERA_LOOK_Y, 0));
  const rayOrigin = useRef(new THREE.Vector3());
  const rayDir = useRef(new THREE.Vector3());
  const raycaster = useRef(new THREE.Raycaster());
  const occludersRef = useRef<THREE.Object3D[]>([]);
  const lastOccluderScanRef = useRef(0);
  const prevTeleportZoneRef = useRef<string | null>(null);
  const pullDistRef = useRef(CAMERA_DISTANCE);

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

    const nowMs = performance.now();
    const worldState = useWorldStore.getState();

    // Reset manual orbit offsets when fast-traveling so the camera lands squarely behind the rover
    if (worldState.teleportZoneId !== prevTeleportZoneRef.current) {
      prevTeleportZoneRef.current = worldState.teleportZoneId;
      if (worldState.teleportZoneId) {
        orbitYawRef.current = 0;
        orbitPitchRef.current = 0;
        pullDistRef.current = CAMERA_DISTANCE;
      }
    }

    // Periodically cache building/landmark meshes marked as camera occluders
    if (occludersRef.current.length === 0 || nowMs - lastOccluderScanRef.current > 2000) {
      const found: THREE.Object3D[] = [];
      scene.traverse((obj) => {
        if (obj.userData?.cameraOccluder) {
          found.push(obj);
        }
      });
      occludersRef.current = found;
      lastOccluderScanRef.current = nowMs;
    }

    // Gentle auto-recenter orbit when driving forward and not dragging
    const idleMs = nowMs - lastDragAtRef.current;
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

    // Raycast from vehicle look origin to desired camera position and pull in front of buildings
    rayOrigin.current.set(target.x, target.y + CAMERA_LOOK_Y + 0.4, target.z);
    rayDir.current.subVectors(desiredPos.current, rayOrigin.current);
    const desiredDist = rayDir.current.length();
    let allowedDist = desiredDist;

    if (desiredDist > 0.01 && occludersRef.current.length > 0) {
      rayDir.current.divideScalar(desiredDist);
      raycaster.current.set(rayOrigin.current, rayDir.current);
      raycaster.current.near = 0.25;
      raycaster.current.far = desiredDist;
      const hits = raycaster.current.intersectObjects(occludersRef.current, true);
      if (hits.length > 0) {
        allowedDist = Math.max(MIN_CAMERA_DIST, hits[0].distance - OCCLUDER_PADDING);
      }
    }

    // Pull in quickly when blocked, ease back out smoothly when clear
    const pullRate = allowedDist < pullDistRef.current ? 16 : 5;
    pullDistRef.current += (allowedDist - pullDistRef.current) * Math.min(1, dt * pullRate);
    if (desiredDist > 0.01 && pullDistRef.current < desiredDist - 0.02) {
      desiredPos.current.copy(rayOrigin.current).addScaledVector(rayDir.current, pullDistRef.current);
    }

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
