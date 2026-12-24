'use client';

import { useFrame } from '@react-three/fiber';
import { Float, Stars, Environment, ContactShadows, OrbitControls } from '@react-three/drei';
import { useRef, useMemo } from 'react';
import * as THREE from 'three';
import portfolioData from '@/data/portfolio.json';
import { deterministicRange, deterministicUnit } from '@/lib/deterministic';

const { projects } = portfolioData;

function ProjectCrystal({
  position,
  color,
  index
}: {
  position: [number, number, number];
  color: string;
  index: number
}) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (meshRef.current) {
      const time = state.clock.elapsedTime * 0.5;
      meshRef.current.rotation.x = Math.sin(time + index) * 0.2;
      meshRef.current.rotation.y = Math.cos(time + index) * 0.2;
      meshRef.current.position.y += Math.sin(time * 2 + index) * 0.002;
    }
  });

  return (
    <Float speed={2} rotationIntensity={2} floatIntensity={1} position={position}>
      <mesh ref={meshRef}>
        <boxGeometry args={[0.7, 0.7, 0.7]} />
        <meshPhysicalMaterial
          color={color}
          transmission={0.6}
          thickness={0.5}
          roughness={0.1}
          metalness={0.4}
          emissive={color}
          emissiveIntensity={0.5}
        />
      </mesh>
      <mesh position={position}>
        <boxGeometry args={[0.72, 0.72, 0.72]} />
        <meshStandardMaterial
          color={color}
          wireframe
          transparent
          opacity={0.3}
          emissive={color}
          emissiveIntensity={2}
        />
      </mesh>
    </Float>
  );
}

function DataStream() {
  const particles = useMemo(() => {
    const palette = ['#00f5ff', '#bc13fe', '#ff006e'];
    return Array.from({ length: 60 }, (_, index) => ({
      position: [
        deterministicRange(index * 6 + 1, -5, 5),
        deterministicRange(index * 6 + 2, -3, 3),
        deterministicRange(index * 6 + 3, -2.5, 2.5),
      ] as [number, number, number],
      color: palette[Math.floor(deterministicUnit(index * 6 + 4) * palette.length)],
      speed: deterministicRange(index * 6 + 5, 0.02, 0.07),
      offset: deterministicRange(index * 6 + 6, 0, Math.PI * 2),
    }));
  }, []);

  return (
    <group>
      {particles.map((p, i) => (
        <mesh key={i} position={p.position}>
          <sphereGeometry args={[0.02, 8, 8]} />
          <meshStandardMaterial
            color={p.color}
            emissive={p.color}
            emissiveIntensity={3}
          />
        </mesh>
      ))}
    </group>
  );
}

export default function ProjectScene() {
  const projectCrystals = useMemo(() => {
    return projects.map((_, i) => {
      const x = (i % 3) * 2.5 - 2.5;
      const z = Math.floor(i / 3) * -2.5;
      const colors = ['#00f5ff', '#bc13fe', '#ff006e', '#0066ff', '#4285F4'];
      return {
        position: [x, 0, z] as [number, number, number],
        color: colors[i % colors.length],
        index: i,
      };
    });
  }, []);

  return (
    <>
      <ambientLight intensity={0.3} />
      <pointLight position={[5, 5, 5]} intensity={1} color="#00f5ff" />
      <pointLight position={[-5, 5, 5]} intensity={1} color="#bc13fe" />
      <Environment preset="city" />
      <Stars radius={50} depth={30} count={2000} factor={4} saturation={0} fade speed={1} />
      {projectCrystals.map((crystal, i) => (
        <ProjectCrystal
          key={i}
          position={crystal.position}
          color={crystal.color}
          index={crystal.index}
        />
      ))}
      <DataStream />
      <ContactShadows position={[0, -2, 0]} opacity={0.3} scale={15} blur={2} />
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        autoRotate
        autoRotateSpeed={0.3}
        maxPolarAngle={Math.PI / 2.1}
        minPolarAngle={Math.PI / 4}
      />
    </>
  );
}
