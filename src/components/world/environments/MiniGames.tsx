'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BallCollider, CuboidCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { useGameStore } from '@/stores/useGameStore';
import { getTerrainHeight } from '../terrainHeight';
import { WATER_LEVEL, worldLiveState } from '../worldLiveState';
import { BOWLING_CENTER } from '../worldObstacles';

const RAMP_POS = { x: 30, z: -14 };
const PIN_SPACING_X = 1.25;
const PIN_SPACING_Z = 1.15;
const BALL_RADIUS = 0.82;
const BALL_START_X = BOWLING_CENTER.x + 6.2;
const BALL_START_Z = BOWLING_CENTER.z;

interface PinSlot {
  id: number;
  x: number;
  z: number;
}

function buildPinTriangle(): PinSlot[] {
  const slots: PinSlot[] = [];
  let id = 0;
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
  playerPosRef,
}: {
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
}) {
  const bowlingResetKey = useGameStore((state) => state.bowlingResetKey);
  const pinRefs = useRef<Array<RapierRigidBody | null>>([]);
  const tempQuat = useRef(new THREE.Quaternion());
  const tempUp = useRef(new THREE.Vector3());
  const lastCheckRef = useRef(0);

  const wasGroundedRef = useRef(true);
  const jumpTakeoffRef = useRef<{ x: number; z: number; t: number } | null>(null);

  // Place the flat wooden bowling deck safely above both the sloping sand bank
  // and the ocean surface so neither the ball nor pins ever get buried or flooded.
  const laneY = useMemo(() => {
    const samples = [
      getTerrainHeight(BOWLING_CENTER.x - 7.8, BOWLING_CENTER.z - 3.6),
      getTerrainHeight(BOWLING_CENTER.x - 7.8, BOWLING_CENTER.z + 3.6),
      getTerrainHeight(BOWLING_CENTER.x, BOWLING_CENTER.z),
      getTerrainHeight(BOWLING_CENTER.x + 10.2, BOWLING_CENTER.z - 3.6),
      getTerrainHeight(BOWLING_CENTER.x + 10.2, BOWLING_CENTER.z + 3.6),
    ];
    return Math.max(WATER_LEVEL + 0.9, ...samples) + 0.25;
  }, []);

  useFrame((state) => {
    const now = state.clock.elapsedTime;
    const px = playerPosRef.current.x;
    const pz = playerPosRef.current.z;
    const grounded = worldLiveState.grounded;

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
        const isRecord = useGameStore.getState().recordJump(distMeters, airSeconds);
        if (isRecord) {
          worldLiveState.checkpointCounter += 1;
        }
      }
    }
    wasGroundedRef.current = grounded;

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

  // Approach ramp on +X edge so the Rover drives effortlessly onto the elevated lane deck
  const deckTopY = laneY + 0.08;
  const deckRightX = BOWLING_CENTER.x + 10.2;
  const rampGroundY = getTerrainHeight(deckRightX + 4.5, BOWLING_CENTER.z);
  const rampRise = Math.max(0.15, deckTopY - rampGroundY);
  const rampRun = 4.8;
  const rampAngle = Math.atan2(rampRise, rampRun);
  const rampLen = Math.hypot(rampRun, rampRise);

  return (
    <group>
      {/* Flat elevated wooden bowling lane deck with solid support base */}
      <group position={[BOWLING_CENTER.x, laneY, BOWLING_CENTER.z]}>
        <RigidBody type="fixed" colliders={false} friction={0.45} userData={{ kind: 'ground' }}>
          <CuboidCollider args={[9.0, 0.14, 3.6]} position={[1.2, -0.06, 0]} />
        </RigidBody>
        {/* Solid deck planks */}
        <mesh position={[1.2, -0.06, 0]} receiveShadow>
          <boxGeometry args={[18.0, 0.28, 7.2]} />
          <meshStandardMaterial color="#c69b6d" roughness={0.55} metalness={0.05} />
        </mesh>
        {/* Deep wooden foundation skirt so lane sits solidly on the coast */}
        <mesh position={[1.2, -1.2, 0]} receiveShadow>
          <boxGeometry args={[17.6, 2.2, 6.8]} />
          <meshStandardMaterial color="#6b4226" roughness={0.92} />
        </mesh>
        {/* Raised side gutters/bumpers */}
        <mesh position={[1.2, 0.22, -3.55]}>
          <boxGeometry args={[18.0, 0.28, 0.24]} />
          <meshStandardMaterial color="#5c3a21" roughness={0.85} />
        </mesh>
        <mesh position={[1.2, 0.22, 3.55]}>
          <boxGeometry args={[18.0, 0.28, 0.24]} />
          <meshStandardMaterial color="#5c3a21" roughness={0.85} />
        </mesh>
        {/* Approach arrow chevrons */}
        {[6.5, 4.5, 2.5].map((ox) => (
          <mesh key={`lane-arrow-${ox}`} position={[ox, 0.1, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
            <ringGeometry args={[0.55, 0.78, 3]} />
            <meshBasicMaterial color="#fef3c7" transparent opacity={0.8} />
          </mesh>
        ))}
      </group>

      {/* Smooth wooden entry ramp on the +X side of the bowling deck */}
      <group
        position={[deckRightX + rampRun / 2 - 0.1, rampGroundY + rampRise / 2 - 0.06, BOWLING_CENTER.z]}
        rotation={[0, 0, rampAngle]}
      >
        <RigidBody type="fixed" colliders={false} friction={0.8} userData={{ kind: 'ground' }}>
          <CuboidCollider args={[rampLen / 2, 0.12, 3.4]} />
        </RigidBody>
        <mesh receiveShadow>
          <boxGeometry args={[rampLen, 0.24, 6.8]} />
          <meshStandardMaterial color="#9e7448" roughness={0.82} />
        </mesh>
      </group>

      {/* Heavy glossy cobalt bowling ball resting clearly ON TOP of the lane deck */}
      <group key={`bowling-ball-${bowlingResetKey}`}>
        <RigidBody
          position={[BALL_START_X, deckTopY + BALL_RADIUS + 0.06, BALL_START_Z]}
          colliders={false}
          mass={1.4}
          restitution={0.35}
          friction={0.14}
          linearDamping={0.12}
          angularDamping={0.1}
          ccd
          userData={{ kind: 'obstacle' }}
        >
          <BallCollider args={[BALL_RADIUS]} />
          <mesh castShadow receiveShadow>
            <sphereGeometry args={[BALL_RADIUS, 24, 24]} />
            <meshStandardMaterial color="#1d4ed8" roughness={0.16} metalness={0.45} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[BALL_RADIUS - 0.015, 0.055, 8, 28]} />
            <meshStandardMaterial color="#fbbf24" roughness={0.3} metalness={0.25} />
          </mesh>
          {[
            [0, BALL_RADIUS - 0.06, -0.15],
            [-0.16, BALL_RADIUS - 0.08, 0.09],
            [0.16, BALL_RADIUS - 0.08, 0.09],
          ].map(([fx, fy, fz], idx) => (
            <mesh key={`hole-${idx}`} position={[fx, fy, fz]}>
              <sphereGeometry args={[0.085, 10, 10]} />
              <meshStandardMaterial color="#090c10" roughness={0.95} />
            </mesh>
          ))}
        </RigidBody>
      </group>

      {/* 10 Dynamic Rapier Physics Bowling Pins standing flush on the lane deck */}
      <group key={`bowling-pins-${bowlingResetKey}`}>
        {PIN_SLOTS.map((pin, idx) => {
          const pinY = deckTopY + 0.85;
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
              <mesh castShadow>
                <cylinderGeometry args={[0.22, 0.34, 1.55, 10]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.45} />
              </mesh>
              <mesh position={[0, 0.38, 0]}>
                <cylinderGeometry args={[0.24, 0.25, 0.2, 10]} />
                <meshStandardMaterial color="#dc2626" />
              </mesh>
              <mesh position={[0, 0.88, 0]} castShadow>
                <sphereGeometry args={[0.22, 10, 10]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.4} />
              </mesh>
            </RigidBody>
          );
        })}
      </group>
    </group>
  );
}
