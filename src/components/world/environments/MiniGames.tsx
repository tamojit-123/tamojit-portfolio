'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { useGameStore } from '@/stores/useGameStore';
import { useThemeStore } from '@/stores/useThemeStore';
import { getTerrainHeight } from '../terrainHeight';
import { worldLiveState } from '../worldLiveState';
import { BOWLING_CENTER } from '../worldObstacles';

const RAMP_POS = { x: 30, z: -14 };
const PIN_SPACING_X = 1.25;
const PIN_SPACING_Z = 1.15;

interface PinSlot {
  id: number;
  x: number;
  z: number;
}

function buildPinTriangle(): PinSlot[] {
  const slots: PinSlot[] = [];
  let id = 0;
  // Classic 10-pin bowling formation (1 - 2 - 3 - 4) facing +X toward spawn approach
  for (let row = 0; row < 4; row++) {
    const count = row + 1;
    const x = BOWLING_CENTER.x - 1.6 - row * PIN_SPACING_Z;
    for (let col = 0; col < count; col++) {
      const z = BOWLING_CENTER.z + (col - (count - 1) / 2) * PIN_SPACING_X;
      slots.push({ id, x, z });
      id += 1;
    }
  }
  return slots;
}

const PIN_SLOTS = buildPinTriangle();

export default function MiniGames({
  isNature,
  playerPosRef,
}: {
  isNature: boolean;
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
}) {
  const bowlingResetKey = useGameStore((state) => state.bowlingResetKey);
  const pinRefs = useRef<Array<RapierRigidBody | null>>([]);
  const tempQuat = useRef(new THREE.Quaternion());
  const tempUp = useRef(new THREE.Vector3());
  const lastCheckRef = useRef(0);

  // Jump-ramp takeoff tracking state (ref-based for zero re-renders)
  const wasGroundedRef = useRef(true);
  const jumpTakeoffRef = useRef<{ x: number; z: number; t: number } | null>(null);

  const laneY = useMemo(
    () => getTerrainHeight(BOWLING_CENTER.x, BOWLING_CENTER.z),
    []
  );

  useFrame((state) => {
    const now = state.clock.elapsedTime;
    const px = playerPosRef.current.x;
    const pz = playerPosRef.current.z;
    const grounded = worldLiveState.grounded;

    // 1. Jump-ramp distance & airtime tracker (near NE ramp at x=30, z=-14)
    if (wasGroundedRef.current && !grounded) {
      const distToRamp = Math.hypot(px - RAMP_POS.x, pz - RAMP_POS.z);
      if (distToRamp < 16 && worldLiveState.speed > 6) {
        jumpTakeoffRef.current = { x: px, z: pz, t: now };
      }
    } else if (!wasGroundedRef.current && grounded && jumpTakeoffRef.current) {
      const takeoff = jumpTakeoffRef.current;
      jumpTakeoffRef.current = null;
      const airSeconds = now - takeoff.t;
      const distMeters = Math.hypot(px - takeoff.x, pz - takeoff.z);
      if (airSeconds >= 0.3 && distMeters >= 4) {
        const isRecord = useGameStore
          .getState()
          .recordJump(distMeters, airSeconds, useThemeStore.getState().theme);
        if (isRecord) {
          worldLiveState.checkpointCounter += 1;
        }
      }
    }
    wasGroundedRef.current = grounded;

    // 2. Count knocked-down bowling pins (~4 Hz)
    if (now - lastCheckRef.current < 0.25) return;
    lastCheckRef.current = now;

    let knocked = 0;
    for (let i = 0; i < PIN_SLOTS.length; i++) {
      const body = pinRefs.current[i];
      if (!body) continue;
      const rot = body.rotation();
      const pos = body.translation();
      tempQuat.current.set(rot.x, rot.y, rot.z, rot.w);
      tempUp.current.set(0, 1, 0).applyQuaternion(tempQuat.current);
      const displaced = Math.hypot(pos.x - PIN_SLOTS[i].x, pos.z - PIN_SLOTS[i].z);
      if (tempUp.current.y < 0.82 || displaced > 0.8) {
        knocked += 1;
      }
    }

    const store = useGameStore.getState();
    if (knocked !== store.bowlingKnocked) {
      const hitStrike = knocked === PIN_SLOTS.length && store.bowlingKnocked < PIN_SLOTS.length;
      store.setBowlingKnocked(knocked);
      if (hitStrike) {
        worldLiveState.collectCounter += 1;
      }
    }
  });

  return (
    <group>
      {/* Flat wooden / neon bowling lane deck (flush with ground) */}
      <group position={[BOWLING_CENTER.x, laneY + 0.04, BOWLING_CENTER.z]}>
        <RigidBody type="fixed" colliders={false} friction={0.65} userData={{ kind: 'ground' }}>
          <CuboidCollider args={[9.0, 0.08, 3.6]} position={[1.2, -0.04, 0]} />
        </RigidBody>
        <mesh position={[1.2, 0, 0]} receiveShadow>
          <boxGeometry args={[18.0, 0.08, 7.2]} />
          <meshStandardMaterial
            color={isNature ? '#c69b6d' : '#081326'}
            roughness={isNature ? 0.6 : 0.2}
            metalness={isNature ? 0.05 : 0.85}
          />
        </mesh>
        {/* Lane side bumper strips */}
        <mesh position={[1.2, 0.08, -3.55]}>
          <boxGeometry args={[18.0, 0.14, 0.22]} />
          <meshStandardMaterial
            color={isNature ? '#6b4226' : '#00f5ff'}
            emissive={isNature ? '#000000' : '#00f5ff'}
            emissiveIntensity={isNature ? 0 : 1.5}
            toneMapped={isNature}
          />
        </mesh>
        <mesh position={[1.2, 0.08, 3.55]}>
          <boxGeometry args={[18.0, 0.14, 0.22]} />
          <meshStandardMaterial
            color={isNature ? '#6b4226' : '#00f5ff'}
            emissive={isNature ? '#000000' : '#00f5ff'}
            emissiveIntensity={isNature ? 0 : 1.5}
            toneMapped={isNature}
          />
        </mesh>
        {/* Approach arrow chevrons */}
        {[6.5, 4.5].map((ox) => (
          <mesh key={`lane-arrow-${ox}`} position={[ox, 0.06, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
            <ringGeometry args={[0.55, 0.78, 3]} />
            <meshBasicMaterial
              color={isNature ? '#fef3c7' : '#ff6b1a'}
              transparent
              opacity={0.75}
              toneMapped={isNature}
            />
          </mesh>
        ))}
      </group>

      {/* 10 Dynamic Rapier Physics Bowling Pins (keyed on resetKey for clean respawn) */}
      <group key={`bowling-pins-${bowlingResetKey}`}>
        {PIN_SLOTS.map((pin, idx) => {
          const pinY = laneY + 1.05;
          return (
            <RigidBody
              key={`pin-${pin.id}`}
              ref={(el) => {
                pinRefs.current[idx] = el;
              }}
              position={[pin.x, pinY, pin.z]}
              colliders="cuboid"
              mass={0.18}
              restitution={0.42}
              friction={0.48}
              linearDamping={0.35}
              angularDamping={0.3}
              userData={{ kind: 'obstacle' }}
            >
              {/* Pin body */}
              <mesh castShadow>
                <cylinderGeometry args={[0.22, 0.34, 1.55, 10]} />
                <meshStandardMaterial
                  color={isNature ? '#f8fafc' : '#0f1d38'}
                  emissive={isNature ? '#000000' : '#00f5ff'}
                  emissiveIntensity={isNature ? 0 : 0.45}
                  roughness={isNature ? 0.45 : 0.2}
                />
              </mesh>
              {/* Classic red / orange neck stripe */}
              <mesh position={[0, 0.38, 0]}>
                <cylinderGeometry args={[0.24, 0.25, 0.2, 10]} />
                <meshStandardMaterial
                  color={isNature ? '#dc2626' : '#ff6b1a'}
                  emissive={isNature ? '#000000' : '#ff6b1a'}
                  emissiveIntensity={isNature ? 0 : 1.5}
                  toneMapped={isNature}
                />
              </mesh>
              {/* Pin head */}
              <mesh position={[0, 0.88, 0]} castShadow>
                <sphereGeometry args={[0.22, 10, 10]} />
                <meshStandardMaterial
                  color={isNature ? '#f8fafc' : '#e0f2fe'}
                  emissive={isNature ? '#000000' : '#00f5ff'}
                  emissiveIntensity={isNature ? 0 : 0.5}
                  roughness={0.4}
                />
              </mesh>
            </RigidBody>
          );
        })}
      </group>
    </group>
  );
}
