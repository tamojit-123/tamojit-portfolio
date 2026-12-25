'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';

interface RoverProps {
  speedRef: React.MutableRefObject<number>;
}

const WHEEL_POSITIONS: Array<[number, number, number]> = [
  [-0.95, 0.38, -1.0],
  [0.95, 0.38, -1.0],
  [-0.95, 0.38, 1.0],
  [0.95, 0.38, 1.0],
];

export default function Rover({ speedRef }: RoverProps) {
  const wheelRefs = useRef<Array<THREE.Mesh | null>>([]);

  useFrame((_, delta) => {
    const spin = speedRef.current * delta * 2.2;
    for (const wheel of wheelRefs.current) {
      if (wheel) wheel.rotation.x -= spin;
    }
  });

  return (
    <group>
      {/* Lower chassis */}
      <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.6, 0.42, 2.75]} />
        <meshStandardMaterial color="#d97706" roughness={0.65} metalness={0.2} />
      </mesh>
      {/* Side wooden/trim bumpers */}
      <mesh position={[0, 0.46, 1.42]} castShadow>
        <boxGeometry args={[1.55, 0.16, 0.14]} />
        <meshStandardMaterial color="#3b2f2f" roughness={0.85} metalness={0.15} />
      </mesh>
      <mesh position={[0, 0.46, -1.42]} castShadow>
        <boxGeometry args={[1.55, 0.16, 0.14]} />
        <meshStandardMaterial color="#3b2f2f" roughness={0.85} metalness={0.15} />
      </mesh>
      {/* Cabin */}
      <mesh position={[0, 1.08, -0.15]} castShadow receiveShadow>
        <boxGeometry args={[1.36, 0.56, 1.55]} />
        <meshStandardMaterial color="#f5e6c8" roughness={0.55} metalness={0.08} />
      </mesh>
      {/* Windshield (front faces -Z) */}
      <mesh position={[0, 1.1, -0.94]}>
        <boxGeometry args={[1.18, 0.38, 0.06]} />
        <meshStandardMaterial color="#1f4e45" roughness={0.15} metalness={0.65} />
      </mesh>
      {/* Rear window */}
      <mesh position={[0, 1.1, 0.64]}>
        <boxGeometry args={[1.08, 0.34, 0.06]} />
        <meshStandardMaterial color="#1f4e45" roughness={0.15} metalness={0.65} />
      </mesh>
      {/* Roof rack */}
      <mesh position={[0, 1.4, -0.15]} castShadow>
        <boxGeometry args={[1.1, 0.08, 1.2]} />
        <meshStandardMaterial color="#5c4033" roughness={0.8} metalness={0.2} />
      </mesh>
      {/* Warm headlights facing -Z */}
      <mesh position={[-0.5, 0.68, -1.39]}>
        <boxGeometry args={[0.28, 0.16, 0.05]} />
        <meshStandardMaterial color="#fffbeb" emissive="#fbbf24" emissiveIntensity={1.6} />
      </mesh>
      <mesh position={[0.5, 0.68, -1.39]}>
        <boxGeometry args={[0.28, 0.16, 0.05]} />
        <meshStandardMaterial color="#fffbeb" emissive="#fbbf24" emissiveIntensity={1.6} />
      </mesh>
      {/* Taillights */}
      <mesh position={[-0.52, 0.66, 1.39]}>
        <boxGeometry args={[0.24, 0.12, 0.05]} />
        <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={1.2} />
      </mesh>
      <mesh position={[0.52, 0.66, 1.39]}>
        <boxGeometry args={[0.24, 0.12, 0.05]} />
        <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={1.2} />
      </mesh>
      {/* Wheels */}
      {WHEEL_POSITIONS.map((pos, index) => (
        <mesh
          key={index}
          ref={(el) => {
            wheelRefs.current[index] = el;
          }}
          position={pos}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
        >
          <cylinderGeometry args={[0.38, 0.38, 0.28, 16]} />
          <meshStandardMaterial color="#232323" roughness={0.9} metalness={0.1} />
        </mesh>
      ))}
    </group>
  );
}
