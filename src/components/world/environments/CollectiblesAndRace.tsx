'use client';

import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '@/stores/useGameStore';
import { useThemeStore } from '@/stores/useThemeStore';
import { getTerrainHeight } from '../terrainHeight';
import { worldLiveState } from '../worldLiveState';

interface WorldPoint {
  id: string;
  x: number;
  z: number;
  yOffset?: number;
}

export const COLLECTIBLES: WorldPoint[] = [
  { id: 'orb-spawn', x: 0, z: -15 },
  { id: 'orb-village-nw', x: -18, z: -10 },
  { id: 'orb-village-ne', x: 18, z: -12 },
  { id: 'orb-camp', x: -34, z: 18, yOffset: 1.8 },
  { id: 'orb-lake', x: 42, z: 24, yOffset: 2.0 },
  { id: 'orb-waterfall', x: 42, z: 9, yOffset: 2.0 },
  { id: 'orb-lookout', x: -52, z: -48, yOffset: 3.1 },
  { id: 'orb-ramp', x: 30, z: -14, yOffset: 3.6 },
  { id: 'orb-east-ridge', x: 66, z: -14 },
  { id: 'orb-south-meadow', x: -24, z: 62 },
  { id: 'orb-west-trail', x: -64, z: 18 },
  { id: 'orb-north-bridge', x: 0, z: -34, yOffset: 6.9 },
];

export const RACE_CHECKPOINTS: Array<{ x: number; z: number; rotY: number }> = [
  { x: 0, z: -10, rotY: 0 }, // Start gate
  { x: 42, z: -26, rotY: -0.95 }, // NE sweep
  { x: 52, z: 34, rotY: 0.25 }, // SE lake side
  { x: 4, z: 72, rotY: 1.55 }, // South straight
  { x: -50, z: 28, rotY: 2.65 }, // SW campsite arc
  { x: -42, z: -28, rotY: 0.72 }, // NW return -> Finish
];

export default function CollectiblesAndRace({
  playerPosRef,
}: {
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
}) {
  const theme = useThemeStore((state) => state.theme);
  const isNature = theme === 'nature';
  const collectedIds = useGameStore((state) => state.collectedIds);
  const raceActive = useGameStore((state) => state.raceActive);
  const raceCheckpoint = useGameStore((state) => state.raceCheckpoint);
  const hydrateProgress = useGameStore((state) => state.hydrateProgress);

  const orbRefs = useRef<Array<THREE.Group | null>>([]);
  const gateRefs = useRef<Array<THREE.Mesh | null>>([]);

  useEffect(() => {
    hydrateProgress();
  }, [hydrateProgress]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const px = playerPosRef.current.x;
    const pz = playerPosRef.current.z;
    const game = useGameStore.getState();

    // Animate & check pickup distance on all 12 collectibles
    for (let i = 0; i < COLLECTIBLES.length; i++) {
      const c = COLLECTIBLES[i];
      if (game.collectedIds.includes(c.id)) continue;

      const grp = orbRefs.current[i];
      if (grp) {
        grp.rotation.y = t * 1.8 + i;
        grp.position.y = getTerrainHeight(c.x, c.z) + (c.yOffset ?? 1.45) + Math.sin(t * 2.6 + i) * 0.28;
      }

      if (Math.hypot(px - c.x, pz - c.z) < 3.6) {
        if (game.collectItem(c.id)) {
          worldLiveState.collectCounter += 1;
        }
      }
    }

    // Pulse & check proximity for race checkpoint gates
    const targetIdx = game.raceActive ? game.raceCheckpoint : 0;
    const activeGate = RACE_CHECKPOINTS[targetIdx];
    const mesh = gateRefs.current[targetIdx];
    if (mesh) {
      const s = 1 + Math.sin(t * 4.5) * 0.05;
      mesh.scale.set(s, s, 1);
    }

    if (activeGate && Math.hypot(px - activeGate.x, pz - activeGate.z) < 5.6) {
      const res = game.advanceCheckpoint(targetIdx, useThemeStore.getState().theme);
      if (res.advanced) {
        worldLiveState.checkpointCounter += 1;
      }
    }
  });

  const activeGateIndex = raceActive ? raceCheckpoint : 0;

  return (
    <group>
      {/* 12 Theme-Matched Collectible Orbs / Identity Discs */}
      {COLLECTIBLES.map((c, i) => {
        if (collectedIds.includes(c.id)) return null;
        const cy = getTerrainHeight(c.x, c.z) + (c.yOffset ?? 1.45);
        return (
          <group
            key={c.id}
            position={[c.x, cy, c.z]}
            ref={(el) => {
              orbRefs.current[i] = el;
            }}
          >
            {isNature ? (
              <>
                <mesh>
                  <octahedronGeometry args={[0.62, 0]} />
                  <meshStandardMaterial
                    color="#fef08a"
                    emissive="#f59e0b"
                    emissiveIntensity={1.9}
                    roughness={0.2}
                    toneMapped={false}
                  />
                </mesh>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.92, 0.05, 6, 20]} />
                  <meshBasicMaterial color="#fde047" />
                </mesh>
              </>
            ) : (
              <>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.72, 0.14, 10, 24]} />
                  <meshBasicMaterial color="#00f5ff" toneMapped={false} />
                </mesh>
                <mesh>
                  <octahedronGeometry args={[0.35, 0]} />
                  <meshBasicMaterial color="#ff6b1a" toneMapped={false} />
                </mesh>
              </>
            )}
          </group>
        );
      })}

      {/* 6 Sequential Time-Trial Race Checkpoint Gates */}
      {RACE_CHECKPOINTS.map((cp, i) => {
        const isTarget = i === activeGateIndex;
        const isStart = i === 0;
        const y = getTerrainHeight(cp.x, cp.z);
        const color = isTarget
          ? isStart && !raceActive
            ? '#22c55e'
            : isNature
              ? '#facc15'
              : '#ff6b1a'
          : isNature
            ? '#a7f3d0'
            : '#00f5ff';

        return (
          <group key={`cp-${i}`} position={[cp.x, y, cp.z]} rotation={[0, cp.rotY, 0]}>
            <mesh
              ref={(el) => {
                gateRefs.current[i] = el;
              }}
              position={[0, 0.15, 0]}
            >
              <torusGeometry args={[4.4, isTarget ? 0.24 : 0.11, 8, 32, Math.PI]} />
              <meshBasicMaterial
                color={color}
                transparent
                opacity={isTarget ? 0.95 : raceActive ? 0.28 : 0.18}
                toneMapped={!isTarget}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
