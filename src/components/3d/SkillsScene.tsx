'use client';

import { useFrame } from '@react-three/fiber';
import {
  Float,
  Stars,
  Environment,
  ContactShadows,
  OrbitControls
} from '@react-three/drei';
import { useRef, useMemo } from 'react';
import * as THREE from 'three';
import portfolioData from '@/data/portfolio.json';
import { deterministicRange } from '@/lib/deterministic';

const { skills } = portfolioData;

function SkillNode({
  color,
  position,
  index
}: {
  color: string;
  position: [number, number, number];
  index: number;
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
          <sphereGeometry args={[0.25, 32, 32]} />
          <meshPhysicalMaterial
            color={color}
            transmission={0.8}
            thickness={0.5}
            roughness={0.1}
            metalness={0.2}
            emissive={color}
            emissiveIntensity={0.5}
          />
        </mesh>
      </Float>
      <mesh position={position} rotation={[Math.PI/2, 0, 0]}>
        <torusGeometry args={[0.35, 0.01, 16, 100]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2} />
      </mesh>
    </group>
  );
}

function HolographicCore() {
  const coreRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (coreRef.current) {
      coreRef.current.rotation.y += 0.005;
      coreRef.current.rotation.x += 0.002;
    }
  });

  return (
    <Float speed={3} rotationIntensity={1} floatIntensity={1}>
      <mesh ref={coreRef}>
        <torusKnotGeometry args={[1, 0.3, 100, 16]} />
        <meshPhysicalMaterial
          color="#00f5ff"
          transmission={0.5}
          roughness={0}
          metalness={1}
          emissive="#00f5ff"
          emissiveIntensity={0.8}
        />
      </mesh>
    </Float>
  );
}

function ConnectionLines() {
  const points = useMemo(() => {
    const nodes: THREE.Vector3[] = [];
    const totalNodes = skills.reduce((acc, cat) => acc + cat.softwareSkills.length, 0);

    for (let i = 0; i < totalNodes; i++) {
      const angle = (i / totalNodes) * Math.PI * 2;
      nodes.push(new THREE.Vector3(Math.cos(angle) * 4, 0, Math.sin(angle) * 4));
    }
    return nodes;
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
            <lineBasicMaterial attach="material" color="#00f5ff" transparent opacity={0.1} />
          </line>
        );
      })}
    </group>
  );
}

export default function SkillsScene() {
  const allSkills = useMemo(() => {
    return skills.flatMap(cat =>
      cat.softwareSkills.map(s => ({
        name: s.skillName,
        color: s.style.color
      }))
    );
  }, []);

  return (
    <>
      <ambientLight intensity={0.3} />
      <pointLight position={[10, 10, 10]} intensity={1} color="#00f5ff" />
      <pointLight position={[-10, -10, -10]} intensity={1} color="#bc13fe" />
      <Environment preset="city" />
      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
      <HolographicCore />
      {allSkills.map((skill, index) => {
        const angle = (index / allSkills.length) * Math.PI * 2;
        const x = Math.cos(angle) * 5;
        const z = Math.sin(angle) * 5;
        return (
          <SkillNode
            key={index}
            index={index}
            color={skill.color}
            position={[x, 0, z]}
          />
        );
      })}
      <ConnectionLines />
      <ContactShadows position={[0, -5, 0]} opacity={0.4} scale={20} blur={2} />
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        autoRotate
        autoRotateSpeed={0.4}
        maxPolarAngle={Math.PI / 2.1}
        minPolarAngle={Math.PI / 4}
      />
    </>
  );
}
