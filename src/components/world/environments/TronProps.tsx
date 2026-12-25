'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { deterministicRange } from '@/lib/deterministic';
import { TRON_TOWERS } from '../worldObstacles';
import { WORLD_ZONES } from '../worldZones';

const ENERGY_PARTICLE_COUNT = 160;

export default function TronProps({ visible }: { visible: boolean }) {
  const towerRef = useRef<THREE.InstancedMesh>(null);
  const capRef = useRef<THREE.InstancedMesh>(null);
  const particlesRef = useRef<THREE.Points>(null);

  const particleGeo = useMemo(() => {
    const positions = new Float32Array(ENERGY_PARTICLE_COUNT * 3);
    for (let i = 0; i < ENERGY_PARTICLE_COUNT; i++) {
      positions[i * 3] = deterministicRange(i * 5 + 21, -110, 110);
      positions[i * 3 + 1] = deterministicRange(i * 5 + 22, 1.0, 16);
      positions[i * 3 + 2] = deterministicRange(i * 5 + 23, -110, 110);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    TRON_TOWERS.forEach((t, i) => {
      dummy.position.set(t.x, t.y + t.h / 2, t.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(t.w, t.h, t.d);
      dummy.updateMatrix();
      towerRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + t.h + 0.08, t.z);
      dummy.scale.set(t.w * 1.04, 0.16, t.d * 1.04);
      dummy.updateMatrix();
      capRef.current?.setMatrixAt(i, dummy.matrix);
    });

    if (towerRef.current) towerRef.current.instanceMatrix.needsUpdate = true;
    if (capRef.current) capRef.current.instanceMatrix.needsUpdate = true;

    return () => {
      particleGeo.dispose();
    };
  }, [particleGeo]);

  useFrame((state) => {
    if (!visible || !particlesRef.current) return;
    particlesRef.current.rotation.y = -state.clock.elapsedTime * 0.025;
    particlesRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.6;
  });

  return (
    <group visible={visible}>
      {/* Solid Rapier colliders active only in Tron theme */}
      {visible && (
        <RigidBody type="fixed" colliders={false} restitution={0.28} userData={{ kind: 'obstacle' }}>
          {TRON_TOWERS.map((t, i) => (
            <CuboidCollider
              key={`tower-${i}`}
              args={[t.w / 2, t.h / 2, t.d / 2]}
              position={[t.x, t.y + t.h / 2, t.z]}
            />
          ))}
          {WORLD_ZONES.map((zone) => {
            const [x, z] = zone.position;
            const angle = Math.atan2(-x, -z);
            const offsetX = x - Math.sin(angle) * 5.2;
            const offsetZ = z - Math.cos(angle) * 5.2;
            return (
              <CuboidCollider
                key={`portal-${zone.id}`}
                args={[2.3, 1.8, 0.45]}
                position={[offsetX, zone.elevation + 1.8, offsetZ]}
                rotation={[0, angle, 0]}
              />
            );
          })}
        </RigidBody>
      )}

      {/* Instanced neon monolith towers */}
      <instancedMesh ref={towerRef} args={[undefined, undefined, TRON_TOWERS.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#070d1d" roughness={0.25} metalness={0.85} />
      </instancedMesh>
      <instancedMesh ref={capRef} args={[undefined, undefined, TRON_TOWERS.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color="#00f5ff"
          emissive="#00f5ff"
          emissiveIntensity={1.6}
          toneMapped={false}
        />
      </instancedMesh>

      {/* Cyber portal arches behind each zone */}
      {WORLD_ZONES.map((zone) => {
        const [x, z] = zone.position;
        const angle = Math.atan2(-x, -z);
        const offsetX = x - Math.sin(angle) * 5.2;
        const offsetZ = z - Math.cos(angle) * 5.2;
        return (
          <group key={zone.id} position={[offsetX, zone.elevation, offsetZ]} rotation={[0, angle, 0]}>
            {/* Base pad */}
            <mesh position={[0, 0.12, 0]}>
              <boxGeometry args={[4.8, 0.24, 2.2]} />
              <meshStandardMaterial color="#0b152a" roughness={0.2} metalness={0.9} />
            </mesh>
            {/* Portal arch ring */}
            <mesh position={[0, 2.5, 0]}>
              <torusGeometry args={[2.1, 0.16, 12, 32, Math.PI]} />
              <meshStandardMaterial
                color={zone.tronColor}
                emissive={zone.tronColor}
                emissiveIntensity={2.0}
                toneMapped={false}
              />
            </mesh>
            {/* Side pylons */}
            <mesh position={[-2.1, 1.3, 0]}>
              <boxGeometry args={[0.32, 2.4, 0.32]} />
              <meshStandardMaterial color="#0f1d38" metalness={0.9} roughness={0.2} />
            </mesh>
            <mesh position={[2.1, 1.3, 0]}>
              <boxGeometry args={[0.32, 2.4, 0.32]} />
              <meshStandardMaterial color="#0f1d38" metalness={0.9} roughness={0.2} />
            </mesh>
            {/* Inner translucent hologram field */}
            <mesh position={[0, 1.6, 0]}>
              <planeGeometry args={[3.9, 2.6]} />
              <meshBasicMaterial color={zone.tronColor} transparent opacity={0.12} side={THREE.DoubleSide} />
            </mesh>
          </group>
        );
      })}

      {/* Rising energy particles */}
      <points ref={particlesRef} geometry={particleGeo}>
        <pointsMaterial
          size={0.15}
          color="#00f5ff"
          transparent
          opacity={0.75}
          sizeAttenuation
          depthWrite={false}
        />
      </points>
    </group>
  );
}
