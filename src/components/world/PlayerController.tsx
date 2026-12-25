'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CuboidCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { useThemeStore } from '@/stores/useThemeStore';
import { useWorldStore } from '@/stores/useWorldStore';
import { getTerrainHeight } from './terrainHeight';
import { WATER_LEVEL, worldLiveState } from './worldLiveState';
import Rover from './vehicles/Rover';
import HoverBike from './vehicles/HoverBike';
import {
  getGroundedSpawnY,
  getSpawnPosition,
  HOVER_BIKE_METRICS,
  ROVER_METRICS,
  SPAWN_X,
  SPAWN_Z,
} from './vehicles/vehicleMetrics';

export interface PlayerReadout {
  x: number;
  z: number;
  headingDeg: number;
  speed: number;
}

interface PlayerControllerProps {
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  playerYawRef: React.MutableRefObject<number>;
  playerSpeedRef: React.MutableRefObject<number>;
  onReadout?: (readout: PlayerReadout) => void;
}

const MAX_SPEED = 19;
const BOOST_SPEED = 31;
const MAX_REVERSE = -9;
const ACCELERATION = 28;
const BOOST_ACCELERATION = 46;
const DRAG = 6.5;
const BRAKE_DRAG = 22;
const TURN_SPEED = 2.5;
const JUMP_IMPULSE = 10.5;

function isEditableFocused(): boolean {
  if (typeof document === 'undefined') return false;
  const el = document.activeElement;
  if (!(el instanceof HTMLElement)) return false;
  return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable;
}

export default function PlayerController({
  playerPosRef,
  playerYawRef,
  playerSpeedRef,
  onReadout,
}: PlayerControllerProps) {
  const rigidBodyRef = useRef<RapierRigidBody>(null);
  const tiltGroupRef = useRef<THREE.Group>(null);
  const speedRef = useRef(0);
  const actualSpeedRef = useRef(0);
  const steerRef = useRef(0);
  const keysRef = useRef<Set<string>>(new Set());
  const jumpQueuedRef = useRef(false);
  const lastJumpAtRef = useRef(0);
  const tempQuat = useRef(new THREE.Quaternion());
  const tempEuler = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));
  const tempProj = useRef(new THREE.Vector3());
  const lastReadoutAtRef = useRef(0);
  const lastCollisionAtRef = useRef(0);
  const wasInWaterRef = useRef(false);

  const theme = useThemeStore((state) => state.theme);
  const setOriginResolver = useThemeStore((state) => state.setOriginResolver);
  const isNature = theme === 'nature';
  const { camera, gl } = useThree();

  // Keyboard listeners
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditableFocused()) return;
      const key = event.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift', ' '].includes(key)) {
        if (key.startsWith('arrow') || key === ' ') {
          event.preventDefault();
        }
        keysRef.current.add(key);
        if (key === ' ') {
          jumpQueuedRef.current = true;
        }
        // Any movement input skips the intro flyover immediately
        if (useWorldStore.getState().introActive) {
          useWorldStore.getState().setIntroActive(false);
        }
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      keysRef.current.delete(event.key.toLowerCase());
    };

    const onBlur = () => {
      keysRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Register player screen-space origin resolver so theme wipe starts at player
  useEffect(() => {
    setOriginResolver(() => {
      const rect = gl.domElement.getBoundingClientRect();
      tempProj.current.copy(playerPosRef.current);
      tempProj.current.y += 1;
      tempProj.current.project(camera);
      const x = ((tempProj.current.x + 1) / 2) * rect.width + rect.left;
      const y = ((-tempProj.current.y + 1) / 2) * rect.height + rect.top;
      return { x, y };
    });

    return () => {
      setOriginResolver(null);
    };
  }, [camera, gl, playerPosRef, setOriginResolver]);

  useFrame((state, delta) => {
    const body = rigidBodyRef.current;
    if (!body) return;

    const dt = Math.min(delta, 0.05);
    const worldStore = useWorldStore.getState();

    // Handle fast-travel teleport requests cleanly (grounded exactly to terrain height)
    if (worldStore.teleportTarget) {
      const target = worldStore.teleportTarget;
      const groundedY = getGroundedSpawnY(target.x, target.z);
      body.setTranslation({ x: target.x, y: groundedY, z: target.z }, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      playerYawRef.current = target.yaw;
      speedRef.current = 0;
      actualSpeedRef.current = 0;
      playerPosRef.current.set(target.x, groundedY, target.z);
      tempEuler.current.set(0, target.yaw, 0);
      tempQuat.current.setFromEuler(tempEuler.current);
      body.setRotation(
        { x: tempQuat.current.x, y: tempQuat.current.y, z: tempQuat.current.z, w: tempQuat.current.w },
        true
      );
      worldStore.clearTeleportTarget();
    }

    const isTransitioning = useThemeStore.getState().isTransitioning;
    const currentVel = body.linvel();
    const translation = body.translation();

    // Grounded & water checks against exact heightfield elevation
    const groundY = getTerrainHeight(translation.x, translation.z);
    const inWater = useThemeStore.getState().theme === 'nature' && translation.y < WATER_LEVEL + 0.5;
    const waterDepth = inWater ? Math.max(0, WATER_LEVEL + 0.5 - translation.y) : 0;
    const onElevatedSurface = Math.abs(currentVel.y) < 1.1;
    const grounded =
      (translation.y - groundY < 0.85 || inWater || onElevatedSurface) &&
      Math.abs(currentVel.y) < 3.5;

    if (inWater && !wasInWaterRef.current) {
      worldLiveState.waterEntryCounter += 1;
      worldLiveState.waterEntrySpeed = Math.max(Math.abs(currentVel.x), Math.abs(currentVel.z), Math.abs(speedRef.current));
    }
    wasInWaterRef.current = inWater;

    if (isTransitioning) {
      // Freeze velocity during 800ms wipe while preserving exact position & rotation
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      speedRef.current = 0;
      steerRef.current = 0;
    } else {
      const keys = keysRef.current;
      const mobile = worldStore.mobileInput;

      const forwardPressed = keys.has('w') || keys.has('arrowup');
      const backPressed = keys.has('s') || keys.has('arrowdown');
      const padBoostActive = performance.now() < worldLiveState.boostPadActiveUntil;
      const boosting = keys.has('shift') || mobile.boost || padBoostActive;

      let throttle = mobile.forward;
      if (forwardPressed) throttle += 1;
      if (backPressed) throttle -= 1;
      if (padBoostActive) throttle = 1;
      throttle = Math.max(-1, Math.min(1, throttle));

      let steer = mobile.turn;
      if (keys.has('a') || keys.has('arrowleft')) steer += 1;
      if (keys.has('d') || keys.has('arrowright')) steer -= 1;
      steer = Math.max(-1, Math.min(1, steer));
      steerRef.current = steer;

      const maxForward = (boosting ? BOOST_SPEED : MAX_SPEED) * (inWater ? 0.58 : 1);
      const accel = (boosting ? BOOST_ACCELERATION : ACCELERATION) * (inWater ? 0.62 : 1);

      // S / Down brakes firmly when moving forward, then reverses smoothly
      if (throttle < 0 && speedRef.current > 0.8) {
        const brakeStep = BRAKE_DRAG * dt;
        speedRef.current = Math.max(0, speedRef.current - brakeStep);
      } else if (throttle !== 0) {
        speedRef.current += throttle * accel * dt;
      } else {
        const decel = (inWater ? DRAG * 1.9 : DRAG) * dt;
        if (Math.abs(speedRef.current) <= decel) {
          speedRef.current = 0;
        } else {
          speedRef.current -= Math.sign(speedRef.current) * decel;
        }
      }

      speedRef.current = Math.max(MAX_REVERSE, Math.min(maxForward, speedRef.current));

      // Sync target speed toward real horizontal velocity if blocked by an obstacle
      const realHorizSpeed = Math.hypot(currentVel.x, currentVel.z);
      if (Math.abs(speedRef.current) > realHorizSpeed + 5.5 && throttle !== 0) {
        speedRef.current = Math.sign(speedRef.current) * (realHorizSpeed + 3.0);
      }

      const steerDir = speedRef.current < -0.5 ? -1 : 1;
      const steerFactor = realHorizSpeed > 0.25 ? 1 : 0.72;
      playerYawRef.current += steer * TURN_SPEED * steerFactor * steerDir * dt;

      const forwardX = -Math.sin(playerYawRef.current);
      const forwardZ = -Math.cos(playerYawRef.current);

      let nextYVel = currentVel.y;
      if (inWater && waterDepth > 0.15) {
        // Gentle buoyancy keeps vehicle skimming shallow water naturally
        const distFromEdge = Math.hypot(translation.x, translation.z);
        if (distFromEdge < 156) {
          nextYVel += (waterDepth * 14 - currentVel.y * 4.5) * dt;
        }
      }
      const wantJump = jumpQueuedRef.current || mobile.jump;
      jumpQueuedRef.current = false;
      const now = state.clock.elapsedTime;
      if (wantJump && grounded && now - lastJumpAtRef.current > 0.35) {
        lastJumpAtRef.current = now;
        nextYVel = JUMP_IMPULSE;
        worldLiveState.jumpCounter += 1;
      }

      body.setLinvel(
        {
          x: forwardX * speedRef.current,
          y: nextYVel,
          z: forwardZ * speedRef.current,
        },
        true
      );

      tempEuler.current.set(0, playerYawRef.current, 0);
      tempQuat.current.setFromEuler(tempEuler.current);
      body.setRotation(
        {
          x: tempQuat.current.x,
          y: tempQuat.current.y,
          z: tempQuat.current.z,
          w: tempQuat.current.w,
        },
        true
      );
    }

    // Respawn back to spawn clearing grounded flush on the actual terrain surface
    if (translation.y < -12) {
      const spawnY = getGroundedSpawnY(SPAWN_X, SPAWN_Z);
      body.setTranslation({ x: SPAWN_X, y: spawnY, z: SPAWN_Z }, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      playerYawRef.current = 0;
      speedRef.current = 0;
      actualSpeedRef.current = 0;
      playerPosRef.current.set(SPAWN_X, spawnY, SPAWN_Z);
    } else {
      playerPosRef.current.set(translation.x, translation.y, translation.z);
    }

    // Smoothly pitch & roll visual vehicle mesh to match terrain slope under wheels
    if (tiltGroupRef.current) {
      const yaw = playerYawRef.current;
      const fx = -Math.sin(yaw);
      const fz = -Math.cos(yaw);
      const rx = Math.cos(yaw);
      const rz = -Math.sin(yaw);

      const hFront = getTerrainHeight(translation.x + fx * 1.25, translation.z + fz * 1.25);
      const hBack = getTerrainHeight(translation.x - fx * 1.25, translation.z - fz * 1.25);
      const hLeft = getTerrainHeight(translation.x - rx * 0.9, translation.z - rz * 0.9);
      const hRight = getTerrainHeight(translation.x + rx * 0.9, translation.z + rz * 0.9);

      const targetPitch = grounded ? Math.atan2(hFront - hBack, 2.5) : 0;
      const targetRoll = grounded ? Math.atan2(hLeft - hRight, 1.8) : 0;
      const blend = Math.min(1, dt * 10);
      tiltGroupRef.current.rotation.x += (targetPitch - tiltGroupRef.current.rotation.x) * blend;
      tiltGroupRef.current.rotation.z += (targetRoll - tiltGroupRef.current.rotation.z) * blend;
    }

    // Use ACTUAL Rapier linear velocity for HUD, wheels, trails, camera FOV & audio
    const postVel = body.linvel();
    const actualSpeed = Math.hypot(postVel.x, postVel.z);
    actualSpeedRef.current = actualSpeed * (speedRef.current < 0 ? -1 : 1);
    playerSpeedRef.current = actualSpeed;
    worldLiveState.speed = actualSpeed;
    worldLiveState.boosting = keysRef.current.has('shift') || worldStore.mobileInput.boost;
    worldLiveState.grounded = grounded;
    worldLiveState.inWater = inWater;
    worldLiveState.playerX = translation.x;
    worldLiveState.playerZ = translation.z;

    // Throttled readout update (~5 Hz) to avoid React re-renders per frame
    if (onReadout && state.clock.elapsedTime - lastReadoutAtRef.current > 0.2) {
      lastReadoutAtRef.current = state.clock.elapsedTime;
      const heading = ((playerYawRef.current * 180) / Math.PI) % 360;
      onReadout({
        x: translation.x,
        z: translation.z,
        headingDeg: (heading + 360) % 360,
        speed: actualSpeed,
      });
    }
  });

  const handleCollision = (payload: { other: { rigidBodyObject?: { userData?: Record<string, unknown> } } }) => {
    const kind = payload.other.rigidBodyObject?.userData?.kind;
    if (kind === 'ground') return;

    const now = performance.now();
    if (now - lastCollisionAtRef.current < 180) return;
    lastCollisionAtRef.current = now;

    const impactSpeed = Math.abs(actualSpeedRef.current);
    const intensity = Math.max(0.18, Math.min(1, impactSpeed / BOOST_SPEED));

    // Gentle bounce-back feel instead of sticking/phasing
    speedRef.current = -speedRef.current * 0.3;

    // Haptic feedback on supported mobile/touch devices
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(Math.round(18 + intensity * 48));
      } catch {
        // Ignore unsupported vibration calls
      }
    }

    useWorldStore.getState().triggerCollision(intensity);
  };

  const metrics = isNature ? ROVER_METRICS : HOVER_BIKE_METRICS;
  const spawnPosition = useMemo(() => getSpawnPosition(), []);

  return (
    <RigidBody
      ref={rigidBodyRef}
      type="dynamic"
      colliders={false}
      position={spawnPosition}
      mass={1}
      linearDamping={0.4}
      angularDamping={1}
      enabledRotations={[false, false, false]}
      canSleep={false}
      onCollisionEnter={handleCollision}
    >
      {/* Per-vehicle collider with bottom flush at RigidBody local y = 0 */}
      <CuboidCollider
        key={isNature ? 'rover-collider' : 'hoverbike-collider'}
        args={metrics.colliderHalfExtents}
        position={[0, metrics.colliderCenterY, 0]}
      />
      {/* Visual tilt wrapper aligns vehicle pitch/roll to terrain slope */}
      <group ref={tiltGroupRef}>
        <group visible={isNature}>
          <Rover speedRef={actualSpeedRef} steerRef={steerRef} />
        </group>
        <group visible={!isNature}>
          <HoverBike speedRef={actualSpeedRef} steerRef={steerRef} />
        </group>
      </group>
    </RigidBody>
  );
}
