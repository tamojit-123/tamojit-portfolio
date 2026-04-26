'use client';

import { Canvas } from '@react-three/fiber';
import { Float, Stars } from '@react-three/drei';
import { Suspense } from 'react';
import { deterministicRange, deterministicUnit } from '@/lib/deterministic';

const STREAM_COLORS = ['#00f5ff', '#bc13fe', '#ff006e'] as const;

function HolographicCube({ position, color }: { position: [number, number, number]; color: string }) {
  return (
    <Float speed={2} rotationIntensity={3} floatIntensity={2} position={position}>
      <mesh>
        <boxGeometry args={[0.8, 0.8, 0.8]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={1}
          transparent
          opacity={0.3}
          wireframe
        />
      </mesh>
    </Float>
  );
}

function DataStream() {
  const particles = Array.from({ length: 50 }, (_, index) => ({
    position: [
      deterministicRange(index * 10 + 1, -5, 5),
      deterministicRange(index * 10 + 2, -2, 2),
      deterministicRange(index * 10 + 3, -2.5, 2.5),
    ] as [number, number, number],
    color: STREAM_COLORS[Math.floor(deterministicUnit(index * 10 + 4) * STREAM_COLORS.length)],
  }));

  return (
    <group>
      {particles.map((particle, i) => (
        <mesh key={i} position={particle.position}>
          <sphereGeometry args={[0.03, 8, 8]} />
          <meshStandardMaterial
            color={particle.color}
            emissive={particle.color}
            emissiveIntensity={2}
          />
        </mesh>
      ))}
    </group>
  );
}

function ProjectGrid() {
  const cubes = [
    { position: [-3, 1, -2] as [number, number, number], color: '#00f5ff' },
    { position: [0, -1, -3] as [number, number, number], color: '#bc13fe' },
    { position: [3, 1, -2] as [number, number, number], color: '#ff006e' },
    { position: [-2, -2, -4] as [number, number, number], color: '#0066ff' },
    { position: [2, -2, -4] as [number, number, number], color: '#4285F4' },
  ];

  return (
    <group>
      {cubes.map((cube, i) => (
        <HolographicCube key={i} position={cube.position} color={cube.color} />
      ))}
    </group>
  );
}

export default function ProjectScene() {
  return (
    <div className="absolute inset-0 -z-10 opacity-20">
      <Canvas
        camera={{ position: [0, 0, 6], fov: 70 }}
        gl={{ antialias: true, alpha: true }}
        className="w-full h-full"
      >
        <Suspense fallback={null}>
          <ambientLight intensity={0.2} />
          <pointLight position={[5, 5, 5]} intensity={0.8} color="#00f5ff" />
          <pointLight position={[-5, 5, 5]} intensity={0.8} color="#bc13fe" />
          <pointLight position={[0, -5, 5]} intensity={0.5} color="#ff006e" />
          <Stars radius={50} depth={30} count={3000} factor={4} saturation={0} fade speed={1} />
          <ProjectGrid />
          <DataStream />
        </Suspense>
      </Canvas>
    </div>
  );
}
