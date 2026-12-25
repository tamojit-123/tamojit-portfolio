'use client';

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CuboidCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { useThemeStore } from '@/stores/useThemeStore';
import { useWorldStore } from '@/stores/useWorldStore';
import Rover from './vehicles/Rover';
import HoverBike from './vehicles/HoverBike';

export interface PlayerReadout {
  x: number;
  z: number;
  headingDeg: number;
  speed: number;
}

interface PlayerControllerProps {
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  playerYawRef: React.MutableRefObject<number>;
  onReadout?: (readout: PlayerReadout) => void;
}

const MAX_SPEED = 18;
const MAX_REVERSE = -8;
const ACCELERATION = 26;
const DRAG = 5.5;
const BRAKE_DRAG = 14;
const TURN_SPEED = 2.4;

function isEditableFocused(): boolean {
  if (typeof document === 'undefined') return false;
  const el = document.activeElement;
  if (!(el instanceof HTMLElement)) return false;
  return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable;
}

export default function PlayerController({
  playerPosRef,
  playerYawRef,
  onReadout,
}: PlayerControllerProps) {
  const rigidBodyRef = useRef<RapierRigidBody>(null);
  const speedRef = useRef(0);
  const keysRef = useRef<Set<string>>(new Set());
  const tempQuat = useRef(new THREE.Quaternion());
  const tempEuler = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));
  const tempProj = useRef(new THREE.Vector3());
  const lastReadoutAtRef = useRef(0);
  const lastCollisionAtRef = useRef(0);

  const theme = useThemeStore((state) => state.theme);
  const setOriginResolver = useThemeStore((state) => state.setOriginResolver);
  const isNature = theme === 'nature';
  const { camera, gl } = useThree();

  // Keyboard listeners
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditableFocused()) return;
      const key = event.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
        if (key.startsWith('arrow') || key === ' ') {
          event.preventDefault();
        }
        keysRef.current.add(key);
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

    // Handle fast-travel teleport requests cleanly
    if (worldStore.teleportTarget) {
      const target = worldStore.teleportTarget;
      body.setTranslation({ x: target.x, y: target.y, z: target.z }, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      playerYawRef.current = target.yaw;
      speedRef.current = 0;
      tempEuler.current.set(0, target.yaw, 0);
      tempQuat.current.setFromEuler(tempEuler.current);
      body.setRotation(
        { x: tempQuat.current.x, y: tempQuat.current.y, z: tempQuat.current.z, w: tempQuat.current.w },
        true
      );
      worldStore.clearTeleportTarget();
    }

    const isTransitioning = useThemeStore.getState().isTransitioning;

    if (isTransitioning) {
      // Freeze velocity during 800ms wipe while preserving exact position & rotation
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      speedRef.current = 0;
    } else {
      const keys = keysRef.current;
      const mobile = useWorldStore.getState().mobileInput;

      let throttle = mobile.forward;
      if (keys.has('w') || keys.has('arrowup')) throttle += 1;
      if (keys.has('s') || keys.has('arrowdown')) throttle -= 1;
      throttle = Math.max(-1, Math.min(1, throttle));

      let steer = mobile.turn;
      if (keys.has('a') || keys.has('arrowleft')) steer += 1;
      if (keys.has('d') || keys.has('arrowright')) steer -= 1;
      steer = Math.max(-1, Math.min(1, steer));

      const braking = keys.has(' ');

      if (throttle !== 0) {
        speedRef.current += throttle * ACCELERATION * dt;
      } else {
        const decel = (braking ? BRAKE_DRAG : DRAG) * dt;
        if (Math.abs(speedRef.current) <= decel) {
          speedRef.current = 0;
        } else {
          speedRef.current -= Math.sign(speedRef.current) * decel;
        }
      }

      if (braking && Math.abs(speedRef.current) > 0) {
        const brakeStep = BRAKE_DRAG * dt;
        speedRef.current =
          Math.abs(speedRef.current) <= brakeStep
            ? 0
            : speedRef.current - Math.sign(speedRef.current) * brakeStep;
      }

      speedRef.current = Math.max(MAX_REVERSE, Math.min(MAX_SPEED, speedRef.current));

      // Allow steering smoothly in place or while driving
      const steerDir = speedRef.current < -0.5 ? -1 : 1;
      const steerFactor = Math.abs(speedRef.current) > 0.2 ? 1 : 0.7;
      playerYawRef.current += steer * TURN_SPEED * steerFactor * steerDir * dt;

      const forwardX = -Math.sin(playerYawRef.current);
      const forwardZ = -Math.cos(playerYawRef.current);

      const currentVel = body.linvel();
      body.setLinvel(
        {
          x: forwardX * speedRef.current,
          y: currentVel.y,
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

    const translation = body.translation();
    // Respawn back to spawn clearing if player drives off the island / platform edge
    if (translation.y < -12) {
      body.setTranslation({ x: 0, y: 2.2, z: 0 }, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      playerYawRef.current = 0;
      speedRef.current = 0;
      playerPosRef.current.set(0, 2.2, 0);
    } else {
      playerPosRef.current.set(translation.x, translation.y, translation.z);
    }

    // Throttled readout update (~5 Hz) to avoid React re-renders per frame
    if (onReadout && state.clock.elapsedTime - lastReadoutAtRef.current > 0.2) {
      lastReadoutAtRef.current = state.clock.elapsedTime;
      const heading = ((playerYawRef.current * 180) / Math.PI) % 360;
      onReadout({
        x: translation.x,
        z: translation.z,
        headingDeg: (heading + 360) % 360,
        speed: Math.abs(speedRef.current),
      });
    }
  });

  const handleCollision = (payload: { other: { rigidBodyObject?: { userData?: Record<string, unknown> } } }) => {
    const kind = payload.other.rigidBodyObject?.userData?.kind;
    if (kind === 'ground') return;

    const now = performance.now();
    if (now - lastCollisionAtRef.current < 180) return;
    lastCollisionAtRef.current = now;

    const impactSpeed = Math.abs(speedRef.current);
    const intensity = Math.max(0.18, Math.min(1, impactSpeed / MAX_SPEED));

    // Gentle bounce-back feel instead of sticking/phasing
    speedRef.current = -speedRef.current * 0.32;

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

  return (
    <RigidBody
      ref={rigidBodyRef}
      type="dynamic"
      colliders={false}
      position={[0, 1.0, 0]}
      mass={1}
      linearDamping={0.4}
      angularDamping={1}
      enabledRotations={[false, false, false]}
      canSleep={false}
      onCollisionEnter={handleCollision}
    >
      <CuboidCollider args={[0.9, 0.7, 1.4]} position={[0, 0.7, 0]} />
      {/* Both vehicles stay mounted inside the same RigidBody — zero reset on theme switch */}
      <group visible={isNature}>
        <Rover speedRef={speedRef} />
      </group>
      <group visible={!isNature}>
        <HoverBike />
      </group>
    </RigidBody>
  );
}
