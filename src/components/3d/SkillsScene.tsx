'use client';

import { Canvas } from '@react-three/fiber';
import { Float, Stars } from '@react-three/drei';
import { Suspense } from 'react';
import { deterministicRange } from '@/lib/deterministic';

interface SkillsSceneProps {
  skillCount: number;
}

const CRYSTAL_COLORS = ['#00f5ff', '#bc13fe', '#ff006e', '#0066ff', '#4285F4', '#FFCA28'] as const;

function SkillCrystal({ position, color }: { position: [number, number, number]; color: string }) {
  return (
    <Float
      speed={1.5}
      rotationIntensity={2}
      floatIntensity={1}
      position={position}
    >
      <mesh>
        <octahedronGeometry args={[0.3, 0]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={2}
          transparent
          opacity={0.8}
        />
      </mesh>
    </Float>
  );
}

function SkillRing({ radius, color }: { radius: number; color: string }) {
  return (
    <mesh rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[radius, 0.015, 16, 100]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={1.5}
        transparent
        opacity={0.6}
      />
    </mesh>
  );
}

function SkillsOrbit({ skillCount }: { skillCount: number }) {
  const crystalCount = Math.min(skillCount * 2, 20);
  const crystals = Array.from({ length: crystalCount }, (_, index) => {
    const angle = (index / crystalCount) * Math.PI * 2;
    const radius = deterministicRange(index * 10 + skillCount + 1, 3, 5);

    return {
      position: [
        Math.cos(angle) * radius,
        deterministicRange(index * 10 + skillCount + 2, -1, 1),
        Math.sin(angle) * radius,
      ] as [number, number, number],
      color: CRYSTAL_COLORS[index % CRYSTAL_COLORS.length],
    };
  });

  return (
    <group>
      {/* Concentric Rings */}
      <SkillRing radius={2.5} color="#00f5ff" />
      <SkillRing radius={3.5} color="#bc13fe" />
      <SkillRing radius={4.5} color="#ff006e" />

      {/* Floating Crystals */}
      {crystals.map((crystal, i) => (
        <SkillCrystal
          key={i}
          position={crystal.position}
          color={crystal.color}
        />
      ))}
    </group>
  );
}

export default function SkillsScene({ skillCount }: SkillsSceneProps) {
  return (
    <div className="absolute inset-0 -z-10 opacity-30">
      <Canvas
        camera={{ position: [0, 0, 10], fov: 60 }}
        gl={{ antialias: true, alpha: true }}
        className="w-full h-full"
      >
        <Suspense fallback={null}>
          <ambientLight intensity={0.3} />
          <pointLight position={[5, 5, 5]} intensity={0.5} color="#00f5ff" />
          <pointLight position={[-5, -5, -5]} intensity={0.5} color="#bc13fe" />
          <Stars radius={50} depth={30} count={2000} factor={4} saturation={0} fade speed={1} />
          <SkillsOrbit skillCount={skillCount} />
        </Suspense>
      </Canvas>
    </div>
  );
}
