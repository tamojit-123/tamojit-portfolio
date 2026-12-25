'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BallCollider, CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { deterministicRange } from '@/lib/deterministic';
import { NATURE_ROCKS, NATURE_TREES } from '../worldObstacles';
import { WORLD_ZONES } from '../worldZones';

const FIREFLY_COUNT = 120;

export default function NatureProps({ visible }: { visible: boolean }) {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const foliageLowRef = useRef<THREE.InstancedMesh>(null);
  const foliageHighRef = useRef<THREE.InstancedMesh>(null);
  const rockRef = useRef<THREE.InstancedMesh>(null);
  const firefliesRef = useRef<THREE.Points>(null);

  const fireflyGeo = useMemo(() => {
    const positions = new Float32Array(FIREFLY_COUNT * 3);
    for (let i = 0; i < FIREFLY_COUNT; i++) {
      positions[i * 3] = deterministicRange(i * 7 + 11, -110, 110);
      positions[i * 3 + 1] = deterministicRange(i * 7 + 12, 1.5, 9.5);
      positions[i * 3 + 2] = deterministicRange(i * 7 + 13, -110, 110);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    NATURE_TREES.forEach((t, i) => {
      dummy.position.set(t.x, t.y + 1.1 * t.scale, t.z);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.set(t.scale, t.scale, t.scale);
      dummy.updateMatrix();
      trunkRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 2.7 * t.scale, t.z);
      dummy.updateMatrix();
      foliageLowRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 4.1 * t.scale, t.z);
      dummy.scale.set(t.scale * 0.72, t.scale * 0.82, t.scale * 0.72);
      dummy.updateMatrix();
      foliageHighRef.current?.setMatrixAt(i, dummy.matrix);
    });

    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (foliageLowRef.current) foliageLowRef.current.instanceMatrix.needsUpdate = true;
    if (foliageHighRef.current) foliageHighRef.current.instanceMatrix.needsUpdate = true;

    NATURE_ROCKS.forEach((r, i) => {
      dummy.position.set(r.x, r.y + r.sy * 0.35, r.z);
      dummy.rotation.set(0, r.rotY, 0);
      dummy.scale.set(r.sx, r.sy, r.sz);
      dummy.updateMatrix();
      rockRef.current?.setMatrixAt(i, dummy.matrix);
    });

    if (rockRef.current) rockRef.current.instanceMatrix.needsUpdate = true;

    return () => {
      fireflyGeo.dispose();
    };
  }, [fireflyGeo]);

  useFrame((state) => {
    if (!visible || !firefliesRef.current) return;
    firefliesRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.65) * 0.45;
    firefliesRef.current.rotation.y = state.clock.elapsedTime * 0.02;
  });

  return (
    <group visible={visible}>
      {/* Solid Rapier colliders active only in Nature theme */}
      {visible && (
        <RigidBody type="fixed" colliders={false} restitution={0.25} userData={{ kind: 'obstacle' }}>
          {NATURE_TREES.map((t, i) => (
            <CylinderCollider
              key={`tree-${i}`}
              args={[1.2 * t.scale, 0.36 * t.scale]}
              position={[t.x, t.y + 1.2 * t.scale, t.z]}
            />
          ))}
          {NATURE_ROCKS.map((r, i) => (
            <BallCollider
              key={`rock-${i}`}
              args={[0.72 * Math.max(r.sx, r.sz)]}
              position={[r.x, r.y + r.sy * 0.35, r.z]}
            />
          ))}
          {WORLD_ZONES.map((zone) => {
            const [x, z] = zone.position;
            const angle = Math.atan2(-x, -z);
            const offsetX = x - Math.sin(angle) * 5.2;
            const offsetZ = z - Math.cos(angle) * 5.2;
            return (
              <CuboidCollider
                key={`pavilion-${zone.id}`}
                args={[2.1, 1.5, 1.4]}
                position={[offsetX, zone.elevation + 1.5, offsetZ]}
                rotation={[0, angle, 0]}
              />
            );
          })}
        </RigidBody>
      )}

      {/* Instanced low-poly pine trees */}
      <instancedMesh ref={trunkRef} args={[undefined, undefined, NATURE_TREES.length]} castShadow>
        <cylinderGeometry args={[0.24, 0.34, 2.2, 6]} />
        <meshStandardMaterial color="#5c4033" roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={foliageLowRef} args={[undefined, undefined, NATURE_TREES.length]} castShadow receiveShadow>
        <coneGeometry args={[1.55, 2.6, 6]} />
        <meshStandardMaterial color="#215e3b" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={foliageHighRef} args={[undefined, undefined, NATURE_TREES.length]} castShadow>
        <coneGeometry args={[1.45, 2.5, 6]} />
        <meshStandardMaterial color="#2f7a4d" roughness={0.85} />
      </instancedMesh>

      {/* Instanced boulders */}
      <instancedMesh ref={rockRef} args={[undefined, undefined, NATURE_ROCKS.length]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.85, 0]} />
        <meshStandardMaterial color="#6c756b" roughness={0.95} metalness={0.05} />
      </instancedMesh>

      {/* Wooden pavilion markers behind each zone */}
      {WORLD_ZONES.map((zone) => {
        const [x, z] = zone.position;
        const angle = Math.atan2(-x, -z);
        const offsetX = x - Math.sin(angle) * 5.2;
        const offsetZ = z - Math.cos(angle) * 5.2;
        return (
          <group key={zone.id} position={[offsetX, zone.elevation, offsetZ]} rotation={[0, angle, 0]}>
            {/* Wooden platform */}
            <mesh position={[0, 0.16, 0]} receiveShadow>
              <boxGeometry args={[4.6, 0.32, 3.2]} />
              <meshStandardMaterial color="#704a30" roughness={0.9} />
            </mesh>
            {/* Four corner posts */}
            {[
              [-1.9, 1.5, -1.2],
              [1.9, 1.5, -1.2],
              [-1.9, 1.5, 1.2],
              [1.9, 1.5, 1.2],
            ].map(([px, py, pz], idx) => (
              <mesh key={idx} position={[px, py, pz]} castShadow>
                <boxGeometry args={[0.24, 2.7, 0.24]} />
                <meshStandardMaterial color="#4e3422" roughness={0.9} />
              </mesh>
            ))}
            {/* Pitched cabin roof */}
            <mesh position={[0, 3.3, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
              <coneGeometry args={[3.4, 1.5, 4]} />
              <meshStandardMaterial color="#3c2a1e" roughness={0.85} />
            </mesh>
            {/* Warm lantern glow */}
            <mesh position={[0, 2.35, 0]}>
              <sphereGeometry args={[0.24, 10, 10]} />
              <meshStandardMaterial color="#fef3c7" emissive={zone.natureColor} emissiveIntensity={2.0} />
            </mesh>
          </group>
        );
      })}

      {/* Floating fireflies */}
      <points ref={firefliesRef} geometry={fireflyGeo}>
        <pointsMaterial
          size={0.18}
          color="#fef08a"
          transparent
          opacity={0.85}
          sizeAttenuation
          depthWrite={false}
        />
      </points>
    </group>
  );
}
