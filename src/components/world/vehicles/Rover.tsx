'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';

interface RoverProps {
  speedRef: React.MutableRefObject<number>;
  steerRef: React.MutableRefObject<number>;
}

const WHEEL_RADIUS = 0.4;
const WHEEL_POSITIONS: Array<{ pos: [number, number, number]; front: boolean }> = [
  { pos: [-0.94, WHEEL_RADIUS, -1.12], front: true },
  { pos: [0.94, WHEEL_RADIUS, -1.12], front: true },
  { pos: [-0.94, WHEEL_RADIUS, 1.08], front: false },
  { pos: [0.94, WHEEL_RADIUS, 1.08], front: false },
];

export default function Rover({ speedRef, steerRef }: RoverProps) {
  const wheelSpinRefs = useRef<Array<THREE.Group | null>>([]);
  const frontSteerRefs = useRef<Array<THREE.Group | null>>([]);

  useFrame((_, delta) => {
    const spin = (speedRef.current / WHEEL_RADIUS) * delta;
    for (const wheel of wheelSpinRefs.current) {
      if (wheel) wheel.rotation.x -= spin;
    }
    const targetSteer = steerRef.current * 0.34;
    for (const pivot of frontSteerRefs.current) {
      if (pivot) pivot.rotation.y += (targetSteer - pivot.rotation.y) * Math.min(1, delta * 12);
    }
  });

  return (
    <group>
      {/* Grounded soft contact shadow directly beneath chassis & tires */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <circleGeometry args={[1.9, 28]} />
        <meshBasicMaterial color="#0b140e" transparent opacity={0.42} depthWrite={false} />
      </mesh>

      {/* Main underbody skid plate */}
      <mesh position={[0, 0.42, 0]} castShadow>
        <boxGeometry args={[1.56, 0.16, 3.25]} />
        <meshStandardMaterial color="#1f2421" roughness={0.85} metalness={0.35} />
      </mesh>

      {/* Lower painted SUV body */}
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.72, 0.5, 3.35]} />
        <meshStandardMaterial color="#c96f18" roughness={0.42} metalness={0.35} />
      </mesh>

      {/* Subtle sloped hood */}
      <mesh position={[0, 0.96, -1.06]} rotation={[0.14, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.6, 0.18, 1.18]} />
        <meshStandardMaterial color="#d97b1e" roughness={0.38} metalness={0.38} />
      </mesh>

      {/* Cabin greenhouse */}
      <mesh position={[0, 1.24, 0.28]} castShadow receiveShadow>
        <boxGeometry args={[1.54, 0.62, 1.98]} />
        <meshStandardMaterial color="#ece0c8" roughness={0.45} metalness={0.12} />
      </mesh>

      {/* Angled front windshield */}
      <mesh position={[0, 1.22, -0.76]} rotation={[-0.38, 0, 0]}>
        <boxGeometry args={[1.4, 0.52, 0.08]} />
        <meshStandardMaterial color="#163532" roughness={0.1} metalness={0.82} />
      </mesh>

      {/* Side tinted windows */}
      <mesh position={[-0.78, 1.24, 0.28]}>
        <boxGeometry args={[0.04, 0.38, 1.62]} />
        <meshStandardMaterial color="#163532" roughness={0.12} metalness={0.78} />
      </mesh>
      <mesh position={[0.78, 1.24, 0.28]}>
        <boxGeometry args={[0.04, 0.38, 1.62]} />
        <meshStandardMaterial color="#163532" roughness={0.12} metalness={0.78} />
      </mesh>

      {/* Rear window */}
      <mesh position={[0, 1.24, 1.28]}>
        <boxGeometry args={[1.34, 0.38, 0.06]} />
        <meshStandardMaterial color="#163532" roughness={0.12} metalness={0.78} />
      </mesh>

      {/* Flared wheel arches / fenders */}
      {WHEEL_POSITIONS.map((w, i) => (
        <mesh key={`arch-${i}`} position={[w.pos[0] > 0 ? 0.87 : -0.87, 0.72, w.pos[2]]} castShadow>
          <boxGeometry args={[0.22, 0.28, 0.94]} />
          <meshStandardMaterial color="#2a2d2b" roughness={0.75} metalness={0.25} />
        </mesh>
      ))}

      {/* Front bull-bar bumper */}
      <mesh position={[0, 0.55, -1.76]} castShadow>
        <boxGeometry args={[1.68, 0.22, 0.18]} />
        <meshStandardMaterial color="#272b28" roughness={0.6} metalness={0.55} />
      </mesh>
      <mesh position={[0, 0.82, -1.81]} castShadow>
        <boxGeometry args={[0.92, 0.08, 0.08]} />
        <meshStandardMaterial color="#272b28" roughness={0.5} metalness={0.65} />
      </mesh>
      {/* Front grille */}
      <mesh position={[0, 0.72, -1.69]}>
        <boxGeometry args={[0.92, 0.28, 0.05]} />
        <meshStandardMaterial color="#141816" roughness={0.8} metalness={0.4} />
      </mesh>

      {/* Rear bumper */}
      <mesh position={[0, 0.52, 1.74]} castShadow>
        <boxGeometry args={[1.66, 0.2, 0.18]} />
        <meshStandardMaterial color="#272b28" roughness={0.6} metalness={0.55} />
      </mesh>

      {/* Rear-mounted spare tire */}
      <group position={[0, 0.92, 1.78]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.36, 0.36, 0.22, 18]} />
          <meshStandardMaterial color="#1d1f1e" roughness={0.92} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.2, 0.2, 0.24, 14]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.8} />
        </mesh>
      </group>

      {/* Side mirrors */}
      <mesh position={[-0.94, 1.12, -0.58]}>
        <boxGeometry args={[0.2, 0.12, 0.14]} />
        <meshStandardMaterial color="#272b28" roughness={0.6} metalness={0.4} />
      </mesh>
      <mesh position={[0.94, 1.12, -0.58]}>
        <boxGeometry args={[0.2, 0.12, 0.14]} />
        <meshStandardMaterial color="#272b28" roughness={0.6} metalness={0.4} />
      </mesh>

      {/* Roof rack & amber LED light bar */}
      <mesh position={[0, 1.6, 0.34]} castShadow>
        <boxGeometry args={[1.22, 0.08, 1.5]} />
        <meshStandardMaterial color="#3b2f26" roughness={0.75} metalness={0.35} />
      </mesh>
      <mesh position={[0, 1.65, -0.44]}>
        <boxGeometry args={[0.98, 0.1, 0.12]} />
        <meshStandardMaterial color="#fffbeb" emissive="#fbbf24" emissiveIntensity={1.6} />
      </mesh>

      {/* Warm headlights (-Z forward) */}
      <mesh position={[-0.6, 0.74, -1.69]}>
        <boxGeometry args={[0.28, 0.16, 0.06]} />
        <meshStandardMaterial color="#fffbeb" emissive="#fbbf24" emissiveIntensity={1.8} />
      </mesh>
      <mesh position={[0.6, 0.74, -1.69]}>
        <boxGeometry args={[0.28, 0.16, 0.06]} />
        <meshStandardMaterial color="#fffbeb" emissive="#fbbf24" emissiveIntensity={1.8} />
      </mesh>

      {/* Taillights */}
      <mesh position={[-0.62, 0.74, 1.69]}>
        <boxGeometry args={[0.26, 0.14, 0.06]} />
        <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={1.3} />
      </mesh>
      <mesh position={[0.62, 0.74, 1.69]}>
        <boxGeometry args={[0.26, 0.14, 0.06]} />
        <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={1.3} />
      </mesh>

      {/* Wheels with rubber tires + metallic alloy rims */}
      {WHEEL_POSITIONS.map((w, index) => (
        <group
          key={index}
          position={w.pos}
          ref={(el) => {
            if (w.front) frontSteerRefs.current[index] = el;
          }}
        >
          <group
            ref={(el) => {
              wheelSpinRefs.current[index] = el;
            }}
          >
            {/* Rubber tire */}
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[WHEEL_RADIUS, WHEEL_RADIUS, 0.3, 18]} />
              <meshStandardMaterial color="#1a1c1b" roughness={0.94} metalness={0.05} />
            </mesh>
            {/* Alloy rim */}
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.22, 0.22, 0.32, 12]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.85} />
            </mesh>
            {/* Lug bar cross-detail so rotation reads clearly */}
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <boxGeometry args={[0.36, 0.07, 0.33]} />
              <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.7} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}
