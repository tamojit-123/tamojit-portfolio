'use client';

import { useFrame } from '@react-three/fiber';
import {
  MeshDistortMaterial,
  Float,
  PerspectiveCamera,
  OrbitControls
} from '@react-three/drei';
import { useRef, useMemo } from 'react';
import * as THREE from 'three';
import portfolioData from '@/data/portfolio.json';
import { deterministicRange } from '@/lib/deterministic';
import { useThemeStore } from '@/stores/useThemeStore';

const { skills } = portfolioData;

function CentralCore({ color }: { color: string }) {
  const coreRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (coreRef.current) {
      coreRef.current.rotation.x += 0.005;
      coreRef.current.rotation.y += 0.005;
    }
  });

  return (
    <Float speed={2} rotationIntensity={1} floatIntensity={1}>
      <mesh ref={coreRef}>
        <icosahedronGeometry args={[1.5, 15]} />
        <MeshDistortMaterial
          color={color}
          speed={3}
          distort={0.3}
          roughness={0}
          metalness={1}
          emissive={color}
          emissiveIntensity={0.5}
        />
      </mesh>
    </Float>
  );
}

function SkillNode({
  position,
  color,
  index
}: {
  position: [number, number, number];
  color: string;
  index: number
}) {
  const meshRef = useRef<THREE.Mesh>(null);

  const orbitRadius = deterministicRange(index * 2 + 1, 4, 6);
  const orbitSpeed = deterministicRange(index * 2 + 2, 0.2, 0.5);

  useFrame((state) => {
    const time = state.clock.elapsedTime * orbitSpeed;
    if (meshRef.current) {
      meshRef.current.position.x = Math.cos(time + index) * orbitRadius;
      meshRef.current.position.z = Math.sin(time + index) * orbitRadius;
      meshRef.current.rotation.y += 0.01;
    }
  });

  return (
    <group>
      <Float speed={2} rotationIntensity={2} floatIntensity={2}>
        <mesh ref={meshRef} position={position}>
          <sphereGeometry args={[0.3, 32, 32]} />
          <meshPhysicalMaterial
            color={color}
            transmission={0.7}
            thickness={0.5}
            roughness={0.1}
            metalness={0.1}
            emissive={color}
            emissiveIntensity={0.5}
          />
        </mesh>
      </Float>
      <mesh position={position} rotation={[Math.PI/2, 0, 0]}>
        <torusGeometry args={[0.4, 0.01, 16, 100]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2} />
      </mesh>
    </group>
  );
}

function NeuralConnections({ color }: { color: string }) {
  const points = useMemo(() => {
    return skills.map((_, i) => {
      const angle = (i / skills.length) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(angle) * 4, 0, Math.sin(angle) * 4);
    });
  }, []);

  return (
    <group>
      {points.map((point, i) => {
        const nextPoint = points[(i + 1) % points.length];
        return (
          <line key={i}>
            <bufferGeometry attach="geometry">
              <bufferAttribute
                attach="attributes-position"
                args={[new Float32Array([...point.toArray(), ...nextPoint.toArray()]), 3]}
              />
            </bufferGeometry>
            <lineBasicMaterial attach="material" color={color} transparent opacity={0.2} />
          </line>
        );
      })}
    </group>
  );
}

export default function HeroScene() {
  const theme = useThemeStore((state) => state.theme);
  const isNature = theme === 'nature';
  const primaryColor = isNature ? '#6ee7b7' : '#00f5ff';
  const secondaryColor = isNature ? '#fbbf24' : '#bc13fe';

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 2, 10]} />
      <ambientLight intensity={0.3} />
      <pointLight position={[10, 10, 10]} intensity={1.5} color={primaryColor} />
      <pointLight position={[-10, -10, -10]} intensity={1} color={secondaryColor} />
      <spotLight position={[0, 10, 0]} angle={0.3} penumbra={1} intensity={2} castShadow />
      <CentralCore color={primaryColor} />
      {skills.map((skill, index) => {
        const angle = (index / skills.length) * Math.PI * 2;
        const x = Math.cos(angle) * 5;
        const z = Math.sin(angle) * 5;
        const color = skill.softwareSkills[0]?.style?.color || primaryColor;
        return (
          <SkillNode
            key={index}
            index={index}
            position={[x, 0, z]}
            color={color}
          />
        );
      })}
      <NeuralConnections color={primaryColor} />
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        autoRotate
        autoRotateSpeed={0.5}
        maxPolarAngle={Math.PI / 1.5}
        minPolarAngle={Math.PI / 3}
      />
    </>
  );
}
