'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';

interface HoverBikeProps {
  speedRef: React.MutableRefObject<number>;
  steerRef: React.MutableRefObject<number>;
}

export default function HoverBike({ speedRef, steerRef }: HoverBikeProps) {
  const leanRef = useRef<THREE.Group>(null);
  const trailRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (leanRef.current) {
      // Dynamic leaning into turns for authentic light-cycle feel
      const targetLean = -steerRef.current * Math.min(0.42, Math.abs(speedRef.current) * 0.02 + 0.08);
      leanRef.current.rotation.z += (targetLean - leanRef.current.rotation.z) * Math.min(1, dt * 10);
    }
    if (trailRef.current) {
      const length = Math.max(0.8, Math.min(5.2, Math.abs(speedRef.current) * 0.22 + 0.7));
      trailRef.current.scale.z = length;
      trailRef.current.position.z = 1.6 + length * 0.45;
    }
  });

  return (
    <group>
      {/* Grounded neon underglow shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <circleGeometry args={[1.65, 28]} />
        <meshBasicMaterial color="#00f5ff" transparent opacity={0.22} depthWrite={false} />
      </mesh>

      <group ref={leanRef}>
        {/* Hubless wide front tire + glowing cyan rim (-Z forward) */}
        <group position={[0, 0.48, -1.26]}>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.42, 0.14, 14, 28]} />
            <meshStandardMaterial color="#060b14" roughness={0.35} metalness={0.8} />
          </mesh>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.38, 0.045, 10, 28]} />
            <meshStandardMaterial
              color="#00f5ff"
              emissive="#00f5ff"
              emissiveIntensity={2.6}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* Hubless wide rear tire + glowing orange rim */}
        <group position={[0, 0.5, 1.24]}>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.44, 0.17, 14, 28]} />
            <meshStandardMaterial color="#060b14" roughness={0.35} metalness={0.8} />
          </mesh>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.4, 0.048, 10, 28]} />
            <meshStandardMaterial
              color="#ff6b1a"
              emissive="#ff6b1a"
              emissiveIntensity={2.4}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* Sleek sculpted fairing body connecting front & rear arches */}
        <mesh position={[0, 0.72, -0.02]} rotation={[0.04, 0, 0]} castShadow>
          <capsuleGeometry args={[0.36, 1.78, 8, 16]} />
          <meshStandardMaterial color="#09101f" roughness={0.18} metalness={0.92} />
        </mesh>

        {/* Front nose cowl sloping over the front wheel */}
        <mesh position={[0, 0.88, -0.96]} rotation={[0.48, 0, 0]} castShadow>
          <boxGeometry args={[0.56, 0.24, 0.92]} />
          <meshStandardMaterial color="#0c1830" roughness={0.16} metalness={0.92} />
        </mesh>

        {/* Tinted aerodynamic canopy / windscreen */}
        <mesh position={[0, 1.08, -0.34]} rotation={[-0.36, 0, 0]}>
          <boxGeometry args={[0.44, 0.2, 0.98]} />
          <meshStandardMaterial
            color="#042438"
            emissive="#00f5ff"
            emissiveIntensity={0.45}
            roughness={0.08}
            metalness={0.95}
          />
        </mesh>

        {/* Leaning rider silhouette & helmet */}
        <mesh position={[0, 1.18, 0.22]} rotation={[0.62, 0, 0]} castShadow>
          <capsuleGeometry args={[0.2, 0.42, 6, 12]} />
          <meshStandardMaterial color="#0b1220" roughness={0.3} metalness={0.85} />
        </mesh>
        <mesh position={[0, 1.44, -0.04]} castShadow>
          <sphereGeometry args={[0.2, 14, 14]} />
          <meshStandardMaterial color="#070d18" roughness={0.15} metalness={0.95} />
        </mesh>
        {/* Helmet visor strip */}
        <mesh position={[0, 1.44, -0.22]}>
          <boxGeometry args={[0.26, 0.08, 0.06]} />
          <meshStandardMaterial
            color="#00f5ff"
            emissive="#00f5ff"
            emissiveIntensity={2.2}
            toneMapped={false}
          />
        </mesh>

        {/* Handlebars */}
        <mesh position={[0, 1.02, -0.68]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.04, 0.04, 0.78, 8]} />
          <meshStandardMaterial color="#1e293b" roughness={0.3} metalness={0.9} />
        </mesh>

        {/* Twin glowing cyan side energy strips */}
        <mesh position={[-0.38, 0.72, -0.02]}>
          <boxGeometry args={[0.05, 0.1, 2.35]} />
          <meshStandardMaterial
            color="#00f5ff"
            emissive="#00f5ff"
            emissiveIntensity={2.4}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0.38, 0.72, -0.02]}>
          <boxGeometry args={[0.05, 0.1, 2.35]} />
          <meshStandardMaterial
            color="#00f5ff"
            emissive="#00f5ff"
            emissiveIntensity={2.4}
            toneMapped={false}
          />
        </mesh>

        {/* Rear orange diffuser tail */}
        <mesh position={[0, 0.62, 1.62]}>
          <boxGeometry args={[0.48, 0.18, 0.1]} />
          <meshStandardMaterial
            color="#ff6b1a"
            emissive="#ff6b1a"
            emissiveIntensity={2.4}
            toneMapped={false}
          />
        </mesh>

        {/* Dynamic velocity-scaled light-ribbon trail */}
        <mesh ref={trailRef} position={[0, 0.52, 2.2]}>
          <boxGeometry args={[0.07, 0.68, 1]} />
          <meshBasicMaterial color="#00f5ff" transparent opacity={0.42} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}
