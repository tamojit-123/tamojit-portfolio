'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';

export default function HoverBike() {
  const bobRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (bobRef.current) {
      bobRef.current.position.y = Math.sin(state.clock.elapsedTime * 3.2) * 0.05;
    }
  });

  return (
    <group ref={bobRef}>
      {/* Main aerodynamic shell */}
      <mesh position={[0, 0.72, 0]} castShadow>
        <boxGeometry args={[0.72, 0.48, 2.75]} />
        <meshStandardMaterial color="#0b1020" roughness={0.2} metalness={0.9} />
      </mesh>
      {/* Sleek canopy */}
      <mesh position={[0, 1.02, -0.1]} castShadow>
        <boxGeometry args={[0.62, 0.32, 1.45]} />
        <meshStandardMaterial
          color="#0a243a"
          emissive="#00f5ff"
          emissiveIntensity={0.4}
          roughness={0.1}
          metalness={0.95}
        />
      </mesh>
      {/* Side glowing energy rails */}
      <mesh position={[-0.39, 0.72, 0]}>
        <boxGeometry args={[0.06, 0.14, 2.55]} />
        <meshStandardMaterial
          color="#00f5ff"
          emissive="#00f5ff"
          emissiveIntensity={2.2}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0.39, 0.72, 0]}>
        <boxGeometry args={[0.06, 0.14, 2.55]} />
        <meshStandardMaterial
          color="#00f5ff"
          emissive="#00f5ff"
          emissiveIntensity={2.2}
          toneMapped={false}
        />
      </mesh>
      {/* Front wheel hub + neon rim (-Z forward) */}
      <mesh position={[0, 0.48, -1.25]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.42, 0.08, 12, 28]} />
        <meshStandardMaterial
          color="#00f5ff"
          emissive="#00f5ff"
          emissiveIntensity={2.4}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, 0.48, -1.25]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.34, 0.34, 0.24, 20]} />
        <meshStandardMaterial color="#050710" roughness={0.25} metalness={0.9} />
      </mesh>
      {/* Rear wheel hub + orange accent rim */}
      <mesh position={[0, 0.48, 1.25]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.42, 0.08, 12, 28]} />
        <meshStandardMaterial
          color="#ff6b1a"
          emissive="#ff6b1a"
          emissiveIntensity={2.2}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, 0.48, 1.25]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.34, 0.34, 0.28, 20]} />
        <meshStandardMaterial color="#050710" roughness={0.25} metalness={0.9} />
      </mesh>
      {/* Subtle rear light ribbon */}
      <mesh position={[0, 0.56, 2.3]}>
        <boxGeometry args={[0.08, 0.62, 1.8]} />
        <meshBasicMaterial color="#ff6b1a" transparent opacity={0.35} />
      </mesh>
    </group>
  );
}
