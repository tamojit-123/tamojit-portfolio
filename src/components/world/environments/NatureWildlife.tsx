'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { deterministicRange } from '@/lib/deterministic';
import { worldLiveState } from '../worldLiveState';

const BIRD_COUNT = 12;
const BUTTERFLY_COUNT = 18;
const FIREFLY_COUNT = 140;

interface FlyerSpec {
  radius: number;
  height: number;
  speed: number;
  phase: number;
  centerX: number;
  centerZ: number;
  color: string;
}

export default function NatureWildlife({ visible }: { visible: boolean }) {
  const birdRefs = useRef<Array<THREE.Group | null>>([]);
  const butterflyRefs = useRef<Array<THREE.Group | null>>([]);
  const firefliesRef = useRef<THREE.Points>(null);
  const fireflyMatRef = useRef<THREE.PointsMaterial>(null);

  const birds = useMemo<FlyerSpec[]>(() => {
    return Array.from({ length: BIRD_COUNT }, (_, i) => ({
      radius: deterministicRange(i * 5 + 1, 28, 72),
      height: deterministicRange(i * 5 + 2, 18, 34),
      speed: deterministicRange(i * 5 + 3, 0.14, 0.28),
      phase: deterministicRange(i * 5 + 4, 0, Math.PI * 2),
      centerX: deterministicRange(i * 5 + 5, -24, 24),
      centerZ: deterministicRange(i * 5 + 6, -24, 24),
      color: i % 2 === 0 ? '#1f2937' : '#334155',
    }));
  }, []);

  const butterflies = useMemo<FlyerSpec[]>(() => {
    const colors = ['#fde047', '#fb923c', '#f472b6', '#67e8f9'];
    return Array.from({ length: BUTTERFLY_COUNT }, (_, i) => ({
      radius: deterministicRange(i * 6 + 31, 4, 16),
      height: deterministicRange(i * 6 + 32, 1.4, 3.6),
      speed: deterministicRange(i * 6 + 33, 0.65, 1.25),
      phase: deterministicRange(i * 6 + 34, 0, Math.PI * 2),
      centerX: deterministicRange(i * 6 + 35, -60, 60),
      centerZ: deterministicRange(i * 6 + 36, -60, 60),
      color: colors[i % colors.length],
    }));
  }, []);

  const fireflyGeo = useMemo(() => {
    const positions = new Float32Array(FIREFLY_COUNT * 3);
    for (let i = 0; i < FIREFLY_COUNT; i++) {
      positions[i * 3] = deterministicRange(i * 7 + 11, -110, 110);
      positions[i * 3 + 1] = deterministicRange(i * 7 + 12, 1.4, 8.8);
      positions[i * 3 + 2] = deterministicRange(i * 7 + 13, -110, 110);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      fireflyGeo.dispose();
    };
  }, [fireflyGeo]);

  useFrame((state) => {
    if (!visible) return;
    const t = state.clock.elapsedTime;

    // Gliding birds with gentle wing flap
    for (let i = 0; i < birds.length; i++) {
      const grp = birdRefs.current[i];
      if (!grp) continue;
      const b = birds[i];
      const angle = t * b.speed + b.phase;
      const x = b.centerX + Math.cos(angle) * b.radius;
      const z = b.centerZ + Math.sin(angle) * b.radius;
      const y = b.height + Math.sin(t * 0.7 + b.phase) * 1.4;
      grp.position.set(x, y, z);
      grp.rotation.y = -angle;
      const flap = Math.sin(t * 5.2 + b.phase) * 0.35;
      const left = grp.children[0];
      const right = grp.children[1];
      if (left) left.rotation.z = flap;
      if (right) right.rotation.z = -flap;
    }

    // Fluttering meadow butterflies
    for (let i = 0; i < butterflies.length; i++) {
      const grp = butterflyRefs.current[i];
      if (!grp) continue;
      const bf = butterflies[i];
      const angle = t * bf.speed + bf.phase;
      grp.position.set(
        bf.centerX + Math.cos(angle) * bf.radius * 0.45,
        bf.height + Math.sin(t * 3.1 + bf.phase) * 0.5,
        bf.centerZ + Math.sin(angle * 1.3) * bf.radius * 0.45
      );
      grp.rotation.y = -angle;
      const flap = Math.sin(t * 18 + bf.phase) * 0.65;
      const left = grp.children[0];
      const right = grp.children[1];
      if (left) left.rotation.z = flap;
      if (right) right.rotation.z = -flap;
    }

    // Fireflies brighten dramatically at dusk and night
    if (firefliesRef.current) {
      firefliesRef.current.position.y = Math.sin(t * 0.65) * 0.45;
      firefliesRef.current.rotation.y = t * 0.02;
    }
    if (fireflyMatRef.current) {
      const night = worldLiveState.dayNightFactor;
      fireflyMatRef.current.opacity = 0.28 + night * 0.7;
      fireflyMatRef.current.size = 0.16 + night * 0.16;
    }
  });

  return (
    <group visible={visible}>
      {/* Gliding bird silhouettes */}
      {birds.map((b, i) => (
        <group
          key={`bird-${i}`}
          ref={(el) => {
            birdRefs.current[i] = el;
          }}
        >
          <mesh position={[-0.38, 0, 0]}>
            <boxGeometry args={[0.75, 0.06, 0.22]} />
            <meshStandardMaterial color={b.color} roughness={0.85} />
          </mesh>
          <mesh position={[0.38, 0, 0]}>
            <boxGeometry args={[0.75, 0.06, 0.22]} />
            <meshStandardMaterial color={b.color} roughness={0.85} />
          </mesh>
        </group>
      ))}

      {/* Meadow butterflies */}
      {butterflies.map((bf, i) => (
        <group
          key={`bf-${i}`}
          ref={(el) => {
            butterflyRefs.current[i] = el;
          }}
        >
          <mesh position={[-0.1, 0, 0]}>
            <planeGeometry args={[0.18, 0.14]} />
            <meshBasicMaterial color={bf.color} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0.1, 0, 0]}>
            <planeGeometry args={[0.18, 0.14]} />
            <meshBasicMaterial color={bf.color} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}

      {/* Night-reactive floating fireflies */}
      <points ref={firefliesRef} geometry={fireflyGeo}>
        <pointsMaterial
          ref={fireflyMatRef}
          size={0.2}
          color="#fef08a"
          transparent
          opacity={0.45}
          sizeAttenuation
          depthWrite={false}
        />
      </points>
    </group>
  );
}
