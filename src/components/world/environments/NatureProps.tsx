'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { BallCollider, CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { deterministicRange } from '@/lib/deterministic';
import { getTerrainHeight } from '../terrainHeight';
import { worldLiveState } from '../worldLiveState';
import {
  CAMP_CENTER,
  NATURE_ROCKS,
  NATURE_TREES,
  type TreeSpecies,
} from '../worldObstacles';
import { WORLD_ZONES } from '../worldZones';
import InstancedGltfGroup, { type InstanceTransform } from './InstancedGltfGroup';
import { NATURE_MODEL_PATHS, applyNaturalPalette } from './natureGltf';
import { createProceduralSurfaceSet } from './proceduralSurfaceTextures';

const EMBER_COUNT = 26;
const MUSHROOM_COUNT = 28;

const VILLAGE_HOMES = [
  { x: -18, z: -18, rotY: 0.65, roof: '#8c3b2b', wall: '#d6c5ab' },
  { x: 18, z: -20, rotY: -0.58, roof: '#3c4a5c', wall: '#d8cbb8' },
  { x: -20, z: 22, rotY: 2.35, roof: '#6b4226', wall: '#d2c2a8' },
];

function toTreeTransforms(species: TreeSpecies): InstanceTransform[] {
  return NATURE_TREES.filter((t) => t.species === species).map((t) => ({
    x: t.x,
    y: t.y - 0.12,
    z: t.z,
    sx: t.scale,
    sy: t.scale,
    sz: t.scale,
    rotY: t.rotY,
  }));
}

function cloneWithNaturalPalette(src: THREE.Object3D): {
  object: THREE.Object3D;
  materials: THREE.Material[];
} {
  const c = src.clone(true);
  const materials: THREE.Material[] = [];
  c.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      const raw = Array.isArray(o.material) ? o.material[0] : o.material;
      if (raw) {
        const mat = raw.clone();
        applyNaturalPalette(mat);
        materials.push(mat);
        o.material = mat;
      }
    }
  });
  return { object: c, materials };
}

export default function NatureProps({ visible }: { visible: boolean }) {
  const { scene: tentScene } = useGLTF(NATURE_MODEL_PATHS.tentOpen);
  const { scene: campfireScene } = useGLTF(NATURE_MODEL_PATHS.campfire);
  const { scene: logStackScene } = useGLTF(NATURE_MODEL_PATHS.logStack);
  const { scene: stumpScene } = useGLTF(NATURE_MODEL_PATHS.stumpRound);

  const flameRef = useRef<THREE.Group>(null);
  const fireLightRef = useRef<THREE.PointLight>(null);
  const embersRef = useRef<THREE.Points>(null);
  const lanternMatRefs = useRef<Array<THREE.MeshStandardMaterial | null>>([]);
  const cabinWindowMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const campY = useMemo(() => getTerrainHeight(CAMP_CENTER.x, CAMP_CENTER.z), []);
  const surfaces = useMemo(() => createProceduralSurfaceSet(), []);

  useEffect(() => {
    return () => {
      surfaces?.dispose();
    };
  }, [surfaces]);

  const pineItems = useMemo(() => toTreeTransforms('pine'), []);
  const pineTallItems = useMemo(() => toTreeTransforms('pineTall'), []);
  const oakItems = useMemo(() => toTreeTransforms('oak'), []);
  const defaultItems = useMemo(() => toTreeTransforms('default'), []);
  const plateauItems = useMemo(() => toTreeTransforms('plateau'), []);

  const rockLargeItems = useMemo<InstanceTransform[]>(
    () =>
      NATURE_ROCKS.filter((r) => r.variant === 'large').map((r) => ({
        x: r.x,
        y: r.y - 0.1,
        z: r.z,
        sx: r.sx,
        sy: r.sy,
        sz: r.sz,
        rotY: r.rotY,
      })),
    []
  );
  const rockSmallItems = useMemo<InstanceTransform[]>(
    () =>
      NATURE_ROCKS.filter((r) => r.variant === 'small').map((r) => ({
        x: r.x,
        y: r.y - 0.08,
        z: r.z,
        sx: r.sx,
        sy: r.sy,
        sz: r.sz,
        rotY: r.rotY,
      })),
    []
  );

  // Shaded glowing mushroom groves scattered near trees
  const mushroomItems = useMemo<InstanceTransform[]>(() => {
    return Array.from({ length: MUSHROOM_COUNT }, (_, i) => {
      const base = NATURE_TREES[(i * 5) % NATURE_TREES.length];
      const ang = deterministicRange(i * 4 + 1, 0, Math.PI * 2);
      const rad = deterministicRange(i * 4 + 2, 1.8, 3.8);
      const x = base.x + Math.cos(ang) * rad;
      const z = base.z + Math.sin(ang) * rad;
      const s = deterministicRange(i * 4 + 3, 3.0, 5.2);
      return {
        x,
        y: getTerrainHeight(x, z) - 0.04,
        z,
        sx: s,
        sy: s,
        sz: s,
        rotY: deterministicRange(i * 4 + 4, 0, Math.PI * 2),
      };
    });
  }, []);

  const {
    tentClone,
    campfireClone,
    logStackClone,
    stumpClones,
    clonedMaterials,
  } = useMemo(() => {
    const tent = cloneWithNaturalPalette(tentScene);
    const campfire = cloneWithNaturalPalette(campfireScene);
    const logStack = cloneWithNaturalPalette(logStackScene);
    const stumps = [0, 1, 2].map(() => cloneWithNaturalPalette(stumpScene));
    return {
      tentClone: tent.object,
      campfireClone: campfire.object,
      logStackClone: logStack.object,
      stumpClones: stumps.map((s) => s.object),
      clonedMaterials: [
        ...tent.materials,
        ...campfire.materials,
        ...logStack.materials,
        ...stumps.flatMap((s) => s.materials),
      ],
    };
  }, [tentScene, campfireScene, logStackScene, stumpScene]);

  const emberGeo = useMemo(() => {
    const positions = new Float32Array(EMBER_COUNT * 3);
    for (let i = 0; i < EMBER_COUNT; i++) {
      positions[i * 3] = deterministicRange(i * 3 + 1, -0.45, 0.45);
      positions[i * 3 + 1] = deterministicRange(i * 3 + 2, 0.2, 2.8);
      positions[i * 3 + 2] = deterministicRange(i * 3 + 3, -0.45, 0.45);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      emberGeo.dispose();
      for (const mat of clonedMaterials) {
        mat.dispose();
      }
    };
  }, [emberGeo, clonedMaterials]);

  useFrame((state, delta) => {
    if (!visible) return;
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);
    const night = worldLiveState.dayNightFactor;

    // Flickering campfire flame & warm bounce light
    if (flameRef.current) {
      const flicker = 0.88 + Math.sin(t * 11) * 0.12 + Math.sin(t * 19) * 0.06;
      flameRef.current.scale.set(1, flicker, 1);
      flameRef.current.rotation.y = t * 1.4;
    }
    if (fireLightRef.current) {
      fireLightRef.current.intensity =
        (1.6 + night * 3.8) * (0.9 + Math.sin(t * 12.5) * 0.12);
    }

    // Rising campfire embers
    const posAttr = embersRef.current?.geometry.attributes.position as THREE.BufferAttribute | undefined;
    if (posAttr) {
      for (let i = 0; i < EMBER_COUNT; i++) {
        let py = posAttr.getY(i) + dt * (0.85 + (i % 3) * 0.25);
        if (py > 3.2) py = 0.22;
        posAttr.setY(i, py);
      }
      posAttr.needsUpdate = true;
    }

    // Brighten lanterns & cabin window at dusk/night
    for (const mat of lanternMatRefs.current) {
      if (mat) mat.emissiveIntensity = 1.6 + night * 2.8;
    }
    if (cabinWindowMatRef.current) {
      cabinWindowMatRef.current.emissiveIntensity = 1.1 + night * 2.6;
    }
  });

  return (
    <group visible={visible}>
      {/* Solid Rapier colliders active only in Nature theme */}
      {visible && (
        <RigidBody type="fixed" colliders={false} restitution={0.25} userData={{ kind: 'obstacle' }}>
          {NATURE_TREES.map((t, i) => (
            <CylinderCollider
              key={`tree-${i}`}
              args={[0.65 * t.scale, 0.19 * t.scale]}
              position={[t.x, t.y + 0.65 * t.scale, t.z]}
            />
          ))}
          {NATURE_ROCKS.map((r, i) => (
            <BallCollider
              key={`rock-${i}`}
              args={[0.4 * Math.max(r.sx, r.sz)]}
              position={[r.x, r.y + r.sy * 0.16, r.z]}
            />
          ))}
          {/* Cabin collider at campsite */}
          <CuboidCollider
            args={[2.4, 2.0, 2.6]}
            position={[CAMP_CENTER.x - 4.8, campY + 2.0, CAMP_CENTER.z - 2.6]}
          />
          {/* Tent, campfire, woodpile & stump seat colliders at campsite */}
          <CuboidCollider
            args={[2.1, 1.4, 1.8]}
            position={[CAMP_CENTER.x + 4.6, campY + 1.4, CAMP_CENTER.z - 1.6]}
            rotation={[0, -Math.PI * 0.68, 0]}
          />
          <CylinderCollider
            args={[0.45, 1.3]}
            position={[CAMP_CENTER.x + 0.4, campY + 0.45, CAMP_CENTER.z + 1.2]}
          />
          <CuboidCollider
            args={[1.1, 0.8, 1.6]}
            position={[CAMP_CENTER.x - 1.4, campY + 0.8, CAMP_CENTER.z - 2.5]}
            rotation={[0, 0.4, 0]}
          />
          {[
            [-1.3, 2.3],
            [2.1, 2.6],
            [0.3, -0.8],
          ].map(([sx, sz], i) => (
            <CylinderCollider
              key={`stump-col-${i}`}
              args={[0.45, 0.65]}
              position={[CAMP_CENTER.x + sx, campY + 0.45, CAMP_CENTER.z + sz]}
            />
          ))}
          {/* Village cottage colliders */}
          {VILLAGE_HOMES.map((home, idx) => (
            <CuboidCollider
              key={`home-col-${idx}`}
              args={[2.6, 2.2, 2.9]}
              position={[home.x, getTerrainHeight(home.x, home.z) + 2.2, home.z]}
              rotation={[0, home.rotY, 0]}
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

      {/* Multi-species Kenney Nature GLB trees */}
      <InstancedGltfGroup url={NATURE_MODEL_PATHS.treePine} items={pineItems} />
      <InstancedGltfGroup url={NATURE_MODEL_PATHS.treePineTall} items={pineTallItems} />
      <InstancedGltfGroup url={NATURE_MODEL_PATHS.treeOak} items={oakItems} />
      <InstancedGltfGroup url={NATURE_MODEL_PATHS.treeDefault} items={defaultItems} />
      <InstancedGltfGroup url={NATURE_MODEL_PATHS.treePlateau} items={plateauItems} />

      {/* Kenney Nature GLB boulders & rocky outcrops */}
      <InstancedGltfGroup url={NATURE_MODEL_PATHS.rockLarge} items={rockLargeItems} />
      <InstancedGltfGroup url={NATURE_MODEL_PATHS.rockSmall} items={rockSmallItems} />

      {/* Glowing red forest mushrooms */}
      <InstancedGltfGroup
        url={NATURE_MODEL_PATHS.mushroomRed}
        items={mushroomItems}
        castShadow={false}
        emissive="#fb7185"
        emissiveIntensity={0.45}
      />

      {/* Cozy valley village cottages visible from spawn */}
      {VILLAGE_HOMES.map((home, idx) => {
        const hy = getTerrainHeight(home.x, home.z);
        return (
          <group
            key={`home-${idx}`}
            position={[home.x, hy, home.z]}
            rotation={[0, home.rotY, 0]}
            userData={{ cameraOccluder: true }}
          >
            {/* Stone base */}
            <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
              <boxGeometry args={[5.4, 0.6, 6.0]} />
              <meshStandardMaterial color="#6b7280" roughness={0.95} />
            </mesh>
            {/* Plaster walls */}
            <mesh position={[0, 2.0, 0]} castShadow receiveShadow>
              <boxGeometry args={[4.8, 2.8, 5.4]} />
              <meshStandardMaterial color={home.wall} roughness={0.9} />
            </mesh>
            {/* Pitched tiled roof */}
            <mesh position={[0, 4.45, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
              <coneGeometry args={[4.6, 2.8, 4]} />
              <meshStandardMaterial color={home.roof} roughness={0.85} />
            </mesh>
            {/* Timber front door */}
            <mesh position={[0, 1.35, 2.72]}>
              <boxGeometry args={[1.15, 2.1, 0.1]} />
              <meshStandardMaterial color="#5c3a21" roughness={0.9} />
            </mesh>
            {/* Warm glowing side & front windows */}
            <mesh position={[1.4, 2.1, 2.72]}>
              <boxGeometry args={[0.9, 0.85, 0.08]} />
              <meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={1.5} />
            </mesh>
            <mesh position={[-1.4, 2.1, 2.72]}>
              <boxGeometry args={[0.9, 0.85, 0.08]} />
              <meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={1.5} />
            </mesh>
            {/* Stone chimney */}
            <mesh position={[1.35, 5.0, -1.2]} castShadow>
              <boxGeometry args={[0.8, 2.4, 0.8]} />
              <meshStandardMaterial color="#57534e" roughness={0.95} />
            </mesh>
          </group>
        );
      })}

      {/* === Cozy Cabin & Campsite Landmark === */}
      <group position={[CAMP_CENTER.x, campY, CAMP_CENTER.z]}>
        {/* Campfire stones + animated flame + embers */}
        <group position={[0.4, 0, 1.2]}>
          <primitive object={campfireClone} scale={[5.0, 5.0, 5.0]} />
          <group ref={flameRef} position={[0, 0.35, 0]}>
            <mesh position={[0, 0.35, 0]}>
              <coneGeometry args={[0.38, 0.95, 7]} />
              <meshBasicMaterial color="#fb923c" />
            </mesh>
            <mesh position={[0, 0.25, 0]}>
              <coneGeometry args={[0.22, 0.65, 6]} />
              <meshBasicMaterial color="#fef08a" />
            </mesh>
          </group>
          <pointLight
            ref={fireLightRef}
            position={[0, 1.4, 0]}
            color="#ff9b42"
            intensity={2.2}
            distance={22}
          />
          <points ref={embersRef} geometry={emberGeo}>
            <pointsMaterial
              size={0.14}
              color="#fde047"
              transparent
              opacity={0.9}
              sizeAttenuation
              depthWrite={false}
            />
          </points>
        </group>

        {/* Open explorer tent */}
        <primitive
          object={tentClone}
          position={[4.6, 0, -1.6]}
          rotation={[0, -Math.PI * 0.68, 0]}
          scale={[5.2, 5.2, 5.2]}
        />

        {/* Woodpile stack */}
        <primitive
          object={logStackClone}
          position={[-1.4, 0, -2.5]}
          rotation={[0, 0.4, 0]}
          scale={[4.8, 4.8, 4.8]}
        />

        {/* Three tree stump seats around the campfire */}
        {[
          [-1.3, 0, 2.3],
          [2.1, 0, 2.6],
          [0.3, 0, -0.8],
        ].map(([sx, sy, sz], i) => (
          <primitive
            key={`stump-${i}`}
            object={stumpClones[i]}
            position={[sx, sy, sz]}
            scale={[4.4, 4.4, 4.4]}
          />
        ))}

        {/* Timber A-frame forest cabin */}
        <group position={[-4.8, 0, -2.6]} rotation={[0, 0.35, 0]} userData={{ cameraOccluder: true }}>
          {/* Stone foundation */}
          <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
            <boxGeometry args={[4.8, 0.5, 5.2]} />
            <meshStandardMaterial color="#6b7280" roughness={0.95} />
          </mesh>
          {/* Log cabin walls */}
          <mesh position={[0, 1.8, 0]} castShadow receiveShadow>
            <boxGeometry args={[4.2, 2.6, 4.6]} />
            <meshStandardMaterial color="#7c4f31" roughness={0.9} />
          </mesh>
          {/* Steep pitched timber roof */}
          <mesh position={[0, 4.0, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[4.1, 2.6, 4]} />
            <meshStandardMaterial color="#3c2a1e" roughness={0.85} />
          </mesh>
          {/* Cozy warm glowing window */}
          <mesh position={[0, 1.9, 2.32]}>
            <boxGeometry args={[1.3, 1.0, 0.08]} />
            <meshStandardMaterial
              ref={cabinWindowMatRef}
              color="#fef3c7"
              emissive="#fbbf24"
              emissiveIntensity={1.4}
            />
          </mesh>
          {/* Stone chimney */}
          <mesh position={[1.2, 4.5, -1.0]} castShadow>
            <boxGeometry args={[0.7, 2.2, 0.7]} />
            <meshStandardMaterial color="#57534e" roughness={0.95} />
          </mesh>
        </group>
      </group>

      {/* Wooden pavilion markers behind each portfolio zone */}
      {WORLD_ZONES.map((zone, zIdx) => {
        const [x, z] = zone.position;
        const angle = Math.atan2(-x, -z);
        const offsetX = x - Math.sin(angle) * 5.2;
        const offsetZ = z - Math.cos(angle) * 5.2;
        return (
          <group
            key={zone.id}
            position={[offsetX, zone.elevation, offsetZ]}
            rotation={[0, angle, 0]}
            userData={{ cameraOccluder: true }}
          >
            <mesh position={[0, 0.16, 0]} receiveShadow>
              <boxGeometry args={[4.6, 0.32, 3.2]} />
              <meshStandardMaterial
                color="#c9a282"
                map={surfaces?.wood.map}
                bumpMap={surfaces?.wood.bumpMap}
                bumpScale={0.03}
                roughness={0.88}
              />
            </mesh>
            {[
              [-1.9, 1.5, -1.2],
              [1.9, 1.5, -1.2],
              [-1.9, 1.5, 1.2],
              [1.9, 1.5, 1.2],
            ].map(([px, py, pz], idx) => (
              <mesh key={idx} position={[px, py, pz]} castShadow>
                <boxGeometry args={[0.24, 2.7, 0.24]} />
                <meshStandardMaterial
                  color="#a68468"
                  map={surfaces?.bark.map}
                  bumpMap={surfaces?.bark.bumpMap}
                  bumpScale={0.03}
                  roughness={0.92}
                />
              </mesh>
            ))}
            <mesh position={[0, 3.3, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
              <coneGeometry args={[3.4, 1.5, 4]} />
              <meshStandardMaterial color="#3c2a1e" roughness={0.85} />
            </mesh>
            {/* Subtle moss tuft flanking each pavilion base */}
            <mesh position={[-1.9, 0.08, 1.35]} scale={[1.1, 0.35, 1.0]} receiveShadow>
              <dodecahedronGeometry args={[0.55, 1]} />
              <meshStandardMaterial map={surfaces?.moss} color="#7ea862" roughness={0.95} />
            </mesh>
            <mesh position={[0, 2.35, 0]}>
              <sphereGeometry args={[0.26, 10, 10]} />
              <meshStandardMaterial
                ref={(el) => {
                  lanternMatRefs.current[zIdx] = el;
                }}
                color="#fef3c7"
                emissive={zone.color}
                emissiveIntensity={1.85}
                toneMapped={false}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
