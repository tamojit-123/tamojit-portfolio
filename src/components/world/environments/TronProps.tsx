'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { deterministicRange } from '@/lib/deterministic';
import { getTerrainHeight } from '../terrainHeight';
import { TRON_TOWERS } from '../worldObstacles';
import { WORLD_ZONES } from '../worldZones';

const ENERGY_PARTICLE_COUNT = 220;
const FLYING_CAR_COUNT = 16;
const STREET_CRUISER_COUNT = 6;

interface FlyingCarSpec {
  radius: number;
  height: number;
  speed: number;
  phase: number;
  dir: number;
  color: string;
}

interface EnergyCubeSpec {
  x: number;
  z: number;
  color: string;
  size: number;
}

const INTERACTIVE_CUBES: EnergyCubeSpec[] = [
  { x: -6, z: -12, color: '#00f5ff', size: 1.15 },
  { x: 6, z: -12, color: '#ff6b1a', size: 1.15 },
  { x: -3.5, z: -16, color: '#00f5ff', size: 0.95 },
  { x: 3.5, z: -16, color: '#00f5ff', size: 0.95 },
  { x: 0, z: -19, color: '#ff6b1a', size: 1.3 },
  { x: -12, z: 6, color: '#00f5ff', size: 1.05 },
  { x: 12, z: 6, color: '#ff6b1a', size: 1.05 },
  { x: -14, z: 10, color: '#ff6b1a', size: 0.9 },
  { x: 14, z: 10, color: '#00f5ff', size: 0.9 },
  { x: -8, z: -48, color: '#00f5ff', size: 1.1 },
  { x: 8, z: -48, color: '#ff6b1a', size: 1.1 },
  { x: 0, z: 32, color: '#00f5ff', size: 1.2 },
];

/**
 * Reusable driveable futuristic flyover overpass with exact matching
 * Rapier CuboidColliders on both ramps and the upper sky-deck.
 */
function NeonFlyover({
  position,
  rotationY = 0,
  deckLength = 22,
  rampLength = 16,
  deckHeight = 5.4,
  width = 7.4,
  accent = '#00f5ff',
}: {
  position: [number, number, number];
  rotationY?: number;
  deckLength?: number;
  rampLength?: number;
  deckHeight?: number;
  width?: number;
  accent?: string;
}) {
  const slopeAngle = Math.atan2(deckHeight, rampLength);
  const rampHyp = Math.hypot(rampLength, deckHeight);
  const halfDeck = deckLength / 2;
  const halfRamp = rampLength / 2;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Solid Rapier driveable deck, climb ramps & support pillars */}
      <RigidBody type="fixed" colliders={false} friction={1.0} restitution={0.02} userData={{ kind: 'ground' }}>
        {/* Flat upper sky-deck */}
        <CuboidCollider args={[width / 2, 0.35, halfDeck]} position={[0, deckHeight - 0.35, 0]} />
        {/* South climb ramp (-Z side -> +Z deck) */}
        <CuboidCollider
          args={[width / 2, 0.35, rampHyp / 2]}
          position={[0, deckHeight / 2 - 0.35, -(halfDeck + halfRamp)]}
          rotation={[-slopeAngle, 0, 0]}
        />
        {/* North descend ramp (+Z side) */}
        <CuboidCollider
          args={[width / 2, 0.35, rampHyp / 2]}
          position={[0, deckHeight / 2 - 0.35, halfDeck + halfRamp]}
          rotation={[slopeAngle, 0, 0]}
        />
      </RigidBody>
      <RigidBody type="fixed" colliders={false} restitution={0.25} userData={{ kind: 'obstacle' }}>
        {[-halfDeck + 2, 0, halfDeck - 2].map((pz, i) => (
          <group key={`pil-col-${i}`}>
            <CuboidCollider
              args={[0.32, deckHeight / 2, 0.32]}
              position={[-(width / 2 - 0.6), deckHeight / 2 - 0.5, pz]}
            />
            <CuboidCollider
              args={[0.32, deckHeight / 2, 0.32]}
              position={[width / 2 - 0.6, deckHeight / 2 - 0.5, pz]}
            />
          </group>
        ))}
      </RigidBody>

      {/* Visual flat upper sky-deck */}
      <mesh position={[0, deckHeight - 0.35, 0]}>
        <boxGeometry args={[width, 0.7, deckLength]} />
        <meshStandardMaterial color="#081326" metalness={0.85} roughness={0.22} />
      </mesh>
      {/* Glowing side rails on deck */}
      <mesh position={[-(width / 2 - 0.16), deckHeight + 0.28, 0]}>
        <boxGeometry args={[0.22, 0.6, deckLength]} />
        <meshBasicMaterial color={accent} toneMapped={false} />
      </mesh>
      <mesh position={[width / 2 - 0.16, deckHeight + 0.28, 0]}>
        <boxGeometry args={[0.22, 0.6, deckLength]} />
        <meshBasicMaterial color={accent} toneMapped={false} />
      </mesh>

      {/* Center glowing lane guide strip */}
      <mesh position={[0, deckHeight + 0.03, 0]}>
        <boxGeometry args={[0.22, 0.04, deckLength - 1]} />
        <meshBasicMaterial color={accent} toneMapped={false} />
      </mesh>

      {/* Visual south climb ramp */}
      <group position={[0, deckHeight / 2 - 0.35, -(halfDeck + halfRamp)]} rotation={[-slopeAngle, 0, 0]}>
        <mesh>
          <boxGeometry args={[width, 0.7, rampHyp]} />
          <meshStandardMaterial color="#0a1730" metalness={0.85} roughness={0.24} />
        </mesh>
        <mesh position={[-(width / 2 - 0.16), 0.55, 0]}>
          <boxGeometry args={[0.2, 0.45, rampHyp]} />
          <meshBasicMaterial color={accent} toneMapped={false} />
        </mesh>
        <mesh position={[width / 2 - 0.16, 0.55, 0]}>
          <boxGeometry args={[0.2, 0.45, rampHyp]} />
          <meshBasicMaterial color={accent} toneMapped={false} />
        </mesh>
      </group>

      {/* Visual north descend ramp */}
      <group position={[0, deckHeight / 2 - 0.35, halfDeck + halfRamp]} rotation={[slopeAngle, 0, 0]}>
        <mesh>
          <boxGeometry args={[width, 0.7, rampHyp]} />
          <meshStandardMaterial color="#0a1730" metalness={0.85} roughness={0.24} />
        </mesh>
        <mesh position={[-(width / 2 - 0.16), 0.55, 0]}>
          <boxGeometry args={[0.2, 0.45, rampHyp]} />
          <meshBasicMaterial color={accent} toneMapped={false} />
        </mesh>
        <mesh position={[width / 2 - 0.16, 0.55, 0]}>
          <boxGeometry args={[0.2, 0.45, rampHyp]} />
          <meshBasicMaterial color={accent} toneMapped={false} />
        </mesh>
      </group>

      {/* Support pillars underneath the deck */}
      {[-halfDeck + 2, 0, halfDeck - 2].map((pz, i) => (
        <group key={`pil-${i}`} position={[0, deckHeight / 2 - 0.5, pz]}>
          <mesh position={[-(width / 2 - 0.6), 0, 0]}>
            <boxGeometry args={[0.55, deckHeight, 0.55]} />
            <meshStandardMaterial color="#0d1d3b" metalness={0.9} roughness={0.25} />
          </mesh>
          <mesh position={[width / 2 - 0.6, 0, 0]}>
            <boxGeometry args={[0.55, deckHeight, 0.55]} />
            <meshStandardMaterial color="#0d1d3b" metalness={0.9} roughness={0.25} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export default function TronProps({ visible }: { visible: boolean }) {
  const towerRef = useRef<THREE.InstancedMesh>(null);
  const capRef = useRef<THREE.InstancedMesh>(null);
  const midBandRef = useRef<THREE.InstancedMesh>(null);
  const spireRef = useRef<THREE.InstancedMesh>(null);
  const particlesRef = useRef<THREE.Points>(null);
  const carRefs = useRef<Array<THREE.Group | null>>([]);
  const cruiserBodyRefs = useRef<Array<RapierRigidBody | null>>([]);
  const cruiserEulerRef = useRef(new THREE.Euler());
  const cruiserQuatRef = useRef(new THREE.Quaternion());
  const ringRef = useRef<THREE.Mesh>(null);

  const flyingCars = useMemo<FlyingCarSpec[]>(() => {
    return Array.from({ length: FLYING_CAR_COUNT }, (_, i) => ({
      radius: i % 2 === 0 ? 48 : 78,
      height: i % 2 === 0 ? 15.5 : 22.5,
      speed: deterministicRange(i * 4 + 1, 0.24, 0.42),
      phase: (i / FLYING_CAR_COUNT) * Math.PI * 2,
      dir: i % 2 === 0 ? 1 : -1,
      color: i % 3 === 0 ? '#ff6b1a' : '#00f5ff',
    }));
  }, []);

  const streetCruisers = useMemo<FlyingCarSpec[]>(() => {
    return Array.from({ length: STREET_CRUISER_COUNT }, (_, i) => ({
      radius: i % 2 === 0 ? 22 : 36,
      height: 1.0,
      speed: deterministicRange(i * 7 + 50, 0.28, 0.44),
      phase: (i / STREET_CRUISER_COUNT) * Math.PI * 2,
      dir: i % 2 === 0 ? 1 : -1,
      color: i % 2 === 0 ? '#00f5ff' : '#ff6b1a',
    }));
  }, []);

  const particleGeo = useMemo(() => {
    const positions = new Float32Array(ENERGY_PARTICLE_COUNT * 3);
    for (let i = 0; i < ENERGY_PARTICLE_COUNT; i++) {
      positions[i * 3] = deterministicRange(i * 5 + 21, -125, 125);
      positions[i * 3 + 1] = deterministicRange(i * 5 + 22, 1.0, 26);
      positions[i * 3 + 2] = deterministicRange(i * 5 + 23, -125, 125);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const colorCyan = new THREE.Color('#00f5ff');
    const colorOrange = new THREE.Color('#ff6b1a');

    TRON_TOWERS.forEach((t, i) => {
      const h = t.h * 1.45;
      const w = t.w * 1.3;
      const d = t.d * 1.3;
      const accent = i % 3 === 0 ? colorOrange : colorCyan;

      dummy.position.set(t.x, t.y + h / 2, t.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      towerRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + h + 0.18, t.z);
      dummy.scale.set(w * 1.05, 0.36, d * 1.05);
      dummy.updateMatrix();
      capRef.current?.setMatrixAt(i, dummy.matrix);
      capRef.current?.setColorAt(i, accent);

      dummy.position.set(t.x, t.y + h * 0.62, t.z);
      dummy.scale.set(w * 1.04, 0.28, d * 1.04);
      dummy.updateMatrix();
      midBandRef.current?.setMatrixAt(i, dummy.matrix);
      midBandRef.current?.setColorAt(i, accent);

      const spireH = i % 2 === 0 ? 7.5 : 0.01;
      dummy.position.set(t.x, t.y + h + spireH / 2, t.z);
      dummy.scale.set(0.24, spireH, 0.24);
      dummy.updateMatrix();
      spireRef.current?.setMatrixAt(i, dummy.matrix);
      spireRef.current?.setColorAt(i, accent);
    });

    if (towerRef.current) towerRef.current.instanceMatrix.needsUpdate = true;
    if (capRef.current) {
      capRef.current.instanceMatrix.needsUpdate = true;
      if (capRef.current.instanceColor) capRef.current.instanceColor.needsUpdate = true;
    }
    if (midBandRef.current) {
      midBandRef.current.instanceMatrix.needsUpdate = true;
      if (midBandRef.current.instanceColor) midBandRef.current.instanceColor.needsUpdate = true;
    }
    if (spireRef.current) {
      spireRef.current.instanceMatrix.needsUpdate = true;
      if (spireRef.current.instanceColor) spireRef.current.instanceColor.needsUpdate = true;
    }

    return () => {
      particleGeo.dispose();
    };
  }, [particleGeo]);

  useFrame((state) => {
    if (!visible) return;
    const t = state.clock.elapsedTime;

    if (particlesRef.current) {
      particlesRef.current.rotation.y = -t * 0.025;
      particlesRef.current.position.y = Math.sin(t * 0.5) * 0.6;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z = t * 0.08;
    }

    // Autonomous futuristic light-cars cruising elevated skyways
    for (let i = 0; i < flyingCars.length; i++) {
      const grp = carRefs.current[i];
      if (!grp) continue;
      const c = flyingCars[i];
      const ang = t * c.speed * c.dir + c.phase;
      const x = Math.cos(ang) * c.radius;
      const z = Math.sin(ang) * c.radius;
      grp.position.set(x, c.height, z);
      grp.rotation.y = -ang + (c.dir > 0 ? 0 : Math.PI);
    }

    // Street-level futuristic hover cruisers with real kinematic collision bodies
    for (let i = 0; i < streetCruisers.length; i++) {
      const body = cruiserBodyRefs.current[i];
      if (!body) continue;
      const c = streetCruisers[i];
      const ang = t * c.speed * c.dir + c.phase;
      const x = Math.cos(ang) * c.radius;
      const z = Math.sin(ang) * c.radius;
      const gy = getTerrainHeight(x, z);
      const yaw = -ang + (c.dir > 0 ? 0 : Math.PI);
      cruiserEulerRef.current.set(0, yaw, 0);
      cruiserQuatRef.current.setFromEuler(cruiserEulerRef.current);
      body.setNextKinematicTranslation({ x, y: gy + 0.65, z });
      body.setNextKinematicRotation({
        x: cruiserQuatRef.current.x,
        y: cruiserQuatRef.current.y,
        z: cruiserQuatRef.current.z,
        w: cruiserQuatRef.current.w,
      });
    }
  });

  return (
    <group visible={visible}>
      {/* Solid Rapier colliders active only in Tron theme */}
      {visible && (
        <RigidBody type="fixed" colliders={false} restitution={0.28} userData={{ kind: 'obstacle' }}>
          {TRON_TOWERS.map((t, i) => {
            const h = t.h * 1.45;
            const w = t.w * 1.3;
            const d = t.d * 1.3;
            return (
              <CuboidCollider
                key={`tower-${i}`}
                args={[w / 2, h / 2, d / 2]}
                position={[t.x, t.y + h / 2, t.z]}
              />
            );
          })}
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

      {/* === Driveable Futuristic Bridges & Flyovers (Climb & Cruise!) === */}
      {visible && (
        <>
          {/* Central East-West Neon Skybridge heading toward Experience & Education */}
          <NeonFlyover
            position={[0, getTerrainHeight(0, -34) - 0.1, -34]}
            rotationY={Math.PI / 2}
            deckLength={24}
            rampLength={16}
            deckHeight={5.6}
            width={7.6}
            accent="#00f5ff"
          />
          {/* North-South Elevated Flyover heading toward Projects */}
          <NeonFlyover
            position={[24, getTerrainHeight(24, 14) - 0.1, 14]}
            rotationY={0}
            deckLength={22}
            rampLength={15}
            deckHeight={5.2}
            width={7.2}
            accent="#ff6b1a"
          />
        </>
      )}

      {/* === Interactive Knockable Futuristic Energy Cubes (Dynamic Physics!) === */}
      {visible &&
        INTERACTIVE_CUBES.map((cube, i) => {
          const cy = getTerrainHeight(cube.x, cube.z) + cube.size * 0.6 + 0.15;
          return (
            <RigidBody
              key={`ecube-${i}`}
              position={[cube.x, cy, cube.z]}
              colliders="cuboid"
              mass={0.45}
              restitution={0.55}
              friction={0.4}
              linearDamping={0.45}
              angularDamping={0.35}
              userData={{ kind: 'obstacle' }}
            >
              <mesh castShadow>
                <boxGeometry args={[cube.size, cube.size, cube.size]} />
                <meshStandardMaterial
                  color="#0a162e"
                  emissive={cube.color}
                  emissiveIntensity={1.6}
                  metalness={0.85}
                  roughness={0.18}
                  toneMapped={false}
                />
              </mesh>
            </RigidBody>
          );
        })}

      {/* Instanced high-rise cyberpunk skyscrapers */}
      <instancedMesh ref={towerRef} args={[undefined, undefined, TRON_TOWERS.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#060c1b" roughness={0.22} metalness={0.9} />
      </instancedMesh>
      <instancedMesh ref={capRef} args={[undefined, undefined, TRON_TOWERS.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={midBandRef} args={[undefined, undefined, TRON_TOWERS.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={spireRef} args={[undefined, undefined, TRON_TOWERS.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      {/* Two elevated neon skyway highway rings */}
      {[
        { radius: 48, height: 14.5, color: '#00f5ff' },
        { radius: 78, height: 21.5, color: '#ff6b1a' },
      ].map((hw, i) => (
        <group key={`hw-${i}`} position={[0, hw.height, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <torusGeometry args={[hw.radius, 0.9, 6, 96]} />
            <meshStandardMaterial color="#071226" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.55, 0]}>
            <torusGeometry args={[hw.radius, 0.16, 6, 96]} />
            <meshBasicMaterial color={hw.color} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Autonomous futuristic light-cars cruising elevated skyways */}
      {flyingCars.map((c, i) => (
        <group
          key={`fcar-${i}`}
          ref={(el) => {
            carRefs.current[i] = el;
          }}
        >
          <mesh>
            <boxGeometry args={[1.6, 0.65, 4.0]} />
            <meshStandardMaterial color="#0b152a" metalness={0.95} roughness={0.18} />
          </mesh>
          <mesh position={[0, 0.36, -0.2]}>
            <boxGeometry args={[1.2, 0.25, 2.0]} />
            <meshBasicMaterial color={c.color} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.05, 5.2]}>
            <boxGeometry args={[0.14, 0.18, 7.6]} />
            <meshBasicMaterial color={c.color} transparent opacity={0.75} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Street-level autonomous hover cruisers with solid kinematic Rapier bodies */}
      {visible &&
        streetCruisers.map((c, i) => (
          <RigidBody
            key={`scruiser-${i}`}
            ref={(el) => {
              cruiserBodyRefs.current[i] = el;
            }}
            type="kinematicPosition"
            colliders={false}
            restitution={0.35}
            userData={{ kind: 'obstacle' }}
          >
            <CuboidCollider args={[0.95, 0.45, 2.15]} />
            <mesh>
              <boxGeometry args={[1.8, 0.65, 4.2]} />
              <meshStandardMaterial color="#0a1428" metalness={0.92} roughness={0.18} />
            </mesh>
            <mesh position={[0, 0.42, -0.15]}>
              <boxGeometry args={[1.3, 0.28, 2.1]} />
              <meshBasicMaterial color={c.color} toneMapped={false} />
            </mesh>
            {/* Twin neon headlights */}
            <mesh position={[-0.6, 0.0, -2.15]}>
              <boxGeometry args={[0.35, 0.14, 0.1]} />
              <meshBasicMaterial color="#e0f2fe" toneMapped={false} />
            </mesh>
            <mesh position={[0.6, 0.0, -2.15]}>
              <boxGeometry args={[0.35, 0.14, 0.1]} />
              <meshBasicMaterial color="#e0f2fe" toneMapped={false} />
            </mesh>
            {/* Glowing rear ribbon trail */}
            <mesh position={[0, 0.05, 5.4]}>
              <boxGeometry args={[0.16, 0.22, 6.8]} />
              <meshBasicMaterial color={c.color} transparent opacity={0.78} toneMapped={false} />
            </mesh>
          </RigidBody>
        ))}

      {/* Giant rotating holographic skyline monument ring */}
      <mesh ref={ringRef} position={[0, 32, -135]}>
        <torusGeometry args={[28, 0.6, 12, 72]} />
        <meshBasicMaterial color="#00f5ff" toneMapped={false} transparent opacity={0.8} />
      </mesh>

      {/* Cyber portal arches behind each zone */}
      {WORLD_ZONES.map((zone) => {
        const [x, z] = zone.position;
        const angle = Math.atan2(-x, -z);
        const offsetX = x - Math.sin(angle) * 5.2;
        const offsetZ = z - Math.cos(angle) * 5.2;
        return (
          <group key={zone.id} position={[offsetX, zone.elevation, offsetZ]} rotation={[0, angle, 0]}>
            <mesh position={[0, 0.12, 0]}>
              <boxGeometry args={[4.8, 0.24, 2.2]} />
              <meshStandardMaterial color="#0b152a" roughness={0.2} metalness={0.9} />
            </mesh>
            <mesh position={[0, 2.5, 0]}>
              <torusGeometry args={[2.1, 0.16, 12, 32, Math.PI]} />
              <meshStandardMaterial
                color={zone.tronColor}
                emissive={zone.tronColor}
                emissiveIntensity={2.0}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[-2.1, 1.3, 0]}>
              <boxGeometry args={[0.32, 2.4, 0.32]} />
              <meshStandardMaterial color="#0f1d38" metalness={0.9} roughness={0.2} />
            </mesh>
            <mesh position={[2.1, 1.3, 0]}>
              <boxGeometry args={[0.32, 2.4, 0.32]} />
              <meshStandardMaterial color="#0f1d38" metalness={0.9} roughness={0.2} />
            </mesh>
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
          size={0.18}
          color="#00f5ff"
          transparent
          opacity={0.78}
          sizeAttenuation
          depthWrite={false}
        />
      </points>
    </group>
  );
}
