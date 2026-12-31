'use client';

import { useEffect, useMemo, useRef } from 'react';
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { useWorldStore } from '@/stores/useWorldStore';
import { getTerrainHeight } from '../terrainHeight';
import { FALLS_DECK_CENTER, LAKE_CENTER } from '../worldObstacles';
import { createFractalTreeVariants } from './proceduralTrees';
import { createProceduralSurfaceSet } from './proceduralSurfaceTextures';
import FallsFoliage, { type WorldLeafAnchor } from './FallsFoliage';
import FallsAtmosphere from './FallsAtmosphere';

const DECK_WIDTH = 8.4; // X extent
const DECK_DEPTH = 10.4; // Z extent
const DECK_THICKNESS = 0.36;
const RAIL_HEIGHT = 1.08;
const POST_SIZE = 0.22;
const RAMP_LENGTH = 5.4;

const LANTERN_CORNERS: Array<[number, number]> = [
  [DECK_WIDTH / 2 - 0.35, -DECK_DEPTH / 2 + 0.35],
  [DECK_WIDTH / 2 - 0.35, DECK_DEPTH / 2 - 0.35],
  [-DECK_WIDTH / 2 + 0.35, -DECK_DEPTH / 2 + 0.35],
  [-DECK_WIDTH / 2 + 0.35, DECK_DEPTH / 2 - 0.35],
];

const SUPPORT_OFFSETS: Array<[number, number]> = [
  [-DECK_WIDTH / 2 + 0.5, -DECK_DEPTH / 2 + 0.5],
  [DECK_WIDTH / 2 - 0.5, -DECK_DEPTH / 2 + 0.5],
  [-DECK_WIDTH / 2 + 0.5, DECK_DEPTH / 2 - 0.5],
  [DECK_WIDTH / 2 - 0.5, DECK_DEPTH / 2 - 0.5],
  [0, -DECK_DEPTH / 2 + 0.5],
  [0, DECK_DEPTH / 2 - 0.5],
];

// Three large fractal hero trees framing the Falls Deck (one per seeded variant)
const HERO_TREES: Array<{ x: number; z: number; scale: number; rotY: number; variant: 0 | 1 | 2 }> = [
  { x: 30.5, z: 3.4, scale: 1.18, rotY: 0.6, variant: 0 },
  { x: 28.6, z: 21.8, scale: 1.08, rotY: 2.2, variant: 1 },
  { x: 49.5, z: 1.5, scale: 1.24, rotY: 4.1, variant: 2 },
];

/**
 * Step 1 hero showcase area overlooking the waterfall and alpine pool.
 * Subsequent effects (alpha-masked ferns/vines, procedural textures, PCSS shadows,
 * N8AO, Water2 flow map, mist, light shafts, emissive bloom) are layered onto this
 * scene one at a time.
 */
export default function FallsDeck({ visible }: { visible: boolean }) {
  const dayPhase = useWorldStore((state) => state.dayPhase);
  const lanternEmissive = dayPhase === 'night' ? 3.6 : dayPhase === 'dusk' ? 2.4 : 1.35;
  const { deckY, westGroundY } = useMemo(() => {
    const lakeY = Math.max(-1.0, getTerrainHeight(LAKE_CENTER.x, LAKE_CENTER.z) + 0.35);
    const centerGround = getTerrainHeight(FALLS_DECK_CENTER.x, FALLS_DECK_CENTER.z);
    const y = Math.max(lakeY + 0.95, centerGround + 0.85);
    const westY = getTerrainHeight(
      FALLS_DECK_CENTER.x - DECK_WIDTH / 2 - RAMP_LENGTH,
      FALLS_DECK_CENTER.z
    );
    return { deckY: y, westGroundY: westY };
  }, []);

  const treeVariants = useMemo(() => createFractalTreeVariants([101, 207, 319], 4), []);
  const surfaces = useMemo(() => createProceduralSurfaceSet(), []);
  const woodRefs = useRef<Array<THREE.InstancedMesh | null>>([]);
  const canopyRefs = useRef<Array<THREE.InstancedMesh | null>>([]);

  // Compute world-space branch tips for alpha-masked leaf cards (Effect #3)
  const leafAnchors = useMemo<WorldLeafAnchor[]>(() => {
    const anchors: WorldLeafAnchor[] = [];
    const rotMat = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    for (const tree of HERO_TREES) {
      const ty = getTerrainHeight(tree.x, tree.z) - 0.15;
      rotMat.makeRotationY(tree.rotY);
      const variant = treeVariants[tree.variant];
      for (const tip of variant.tips) {
        pos.copy(tip.position).applyMatrix4(rotMat).multiplyScalar(tree.scale);
        anchors.push({
          x: tree.x + pos.x,
          y: ty + pos.y,
          z: tree.z + pos.z,
          scale: tip.scale * tree.scale,
        });
      }
    }
    return anchors;
  }, [treeVariants]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    HERO_TREES.forEach((tree) => {
      const ty = getTerrainHeight(tree.x, tree.z) - 0.15;
      dummy.position.set(tree.x, ty, tree.z);
      dummy.rotation.set(0, tree.rotY, 0);
      dummy.scale.setScalar(tree.scale);
      dummy.updateMatrix();

      const wMesh = woodRefs.current[tree.variant];
      const cMesh = canopyRefs.current[tree.variant];
      if (wMesh) {
        wMesh.setMatrixAt(0, dummy.matrix);
        wMesh.instanceMatrix.needsUpdate = true;
      }
      if (cMesh) {
        cMesh.setMatrixAt(0, dummy.matrix);
        cMesh.instanceMatrix.needsUpdate = true;
      }
    });
  }, [treeVariants]);

  useEffect(() => {
    return () => {
      for (const v of treeVariants) {
        v.wood.dispose();
        v.canopy.dispose();
      }
      surfaces?.dispose();
    };
  }, [treeVariants, surfaces]);

  const rampRise = Math.max(0.2, deckY - westGroundY);
  const rampHyp = Math.hypot(RAMP_LENGTH, rampRise);
  const rampAngle = Math.atan2(rampRise, RAMP_LENGTH);
  const rampCenterX = -DECK_WIDTH / 2 - RAMP_LENGTH / 2;
  const rampCenterY = -rampRise / 2;

  const eastBalusters = useMemo(() => {
    const list: number[] = [];
    const count = 9;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      list.push(-DECK_DEPTH / 2 + 0.5 + t * (DECK_DEPTH - 1.0));
    }
    return list;
  }, []);

  const sideBalusters = useMemo(() => {
    const list: number[] = [];
    const count = 7;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      list.push(-DECK_WIDTH / 2 + 0.5 + t * (DECK_WIDTH - 1.0));
    }
    return list;
  }, []);

  return (
    <group name="falls-deck" visible={visible}>
      {/* Instanced fractal hero trees framing the Falls Deck */}
      {treeVariants.map((variant, idx) => (
        <group key={`fractal-tree-${variant.seed}`}>
          <instancedMesh
            ref={(el) => {
              woodRefs.current[idx] = el;
            }}
            args={[variant.wood, undefined, 1]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              vertexColors
              map={surfaces?.bark.map}
              bumpMap={surfaces?.bark.bumpMap}
              bumpScale={0.04}
              roughness={0.92}
            />
          </instancedMesh>
          <instancedMesh
            ref={(el) => {
              canopyRefs.current[idx] = el;
            }}
            args={[variant.canopy, undefined, 1]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial vertexColors roughness={0.86} />
          </instancedMesh>
        </group>
      ))}

      {/* Alpha-masked leaf cards, ferns, and cliff vines with shadow cut-outs & wind */}
      <FallsFoliage visible={visible} leafAnchors={leafAnchors} />

      {/* Effects #9 & #10: Vertex-animated mist/spray and golden-hour light shafts */}
      <FallsAtmosphere visible={visible} />

      {/* Simple trunk colliders for hero fractal trees */}
      {visible && (
        <RigidBody type="fixed" colliders={false} restitution={0.2} userData={{ kind: 'obstacle' }}>
          {HERO_TREES.map((tree, idx) => {
            const ty = getTerrainHeight(tree.x, tree.z);
            return (
              <CylinderCollider
                key={`ft-col-${idx}`}
                args={[2.2 * tree.scale, 0.52 * tree.scale]}
                position={[tree.x, ty + 2.0 * tree.scale, tree.z]}
              />
            );
          })}
        </RigidBody>
      )}

      {/* Wooden deck structure */}
      <group position={[FALLS_DECK_CENTER.x, deckY, FALLS_DECK_CENTER.z]}>
        {/* Solid deck and approach ramp colliders */}
        {visible && (
          <RigidBody type="fixed" colliders={false} userData={{ kind: 'ground' }}>
            <CuboidCollider
              args={[DECK_WIDTH / 2, DECK_THICKNESS / 2, DECK_DEPTH / 2]}
              position={[0, -DECK_THICKNESS / 2, 0]}
            />
            <CuboidCollider
              args={[rampHyp / 2, 0.18, 2.3]}
              position={[rampCenterX, rampCenterY - 0.12, 0]}
              rotation={[0, 0, rampAngle]}
            />
          </RigidBody>
        )}

        {/* Main wooden deck platform */}
        <mesh position={[0, -DECK_THICKNESS / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[DECK_WIDTH, DECK_THICKNESS, DECK_DEPTH]} />
          <meshStandardMaterial
            color="#d8b496"
            map={surfaces?.wood.map}
            bumpMap={surfaces?.wood.bumpMap}
            bumpScale={0.03}
            roughness={0.86}
          />
        </mesh>

        {/* Subtle plank trim strips along the edges */}
        <mesh position={[DECK_WIDTH / 2 - 0.12, 0.02, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.24, 0.08, DECK_DEPTH + 0.1]} />
          <meshStandardMaterial
            color="#9e7454"
            map={surfaces?.wood.map}
            bumpMap={surfaces?.wood.bumpMap}
            bumpScale={0.025}
            roughness={0.9}
          />
        </mesh>
        <mesh position={[-DECK_WIDTH / 2 + 0.12, 0.02, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.24, 0.08, DECK_DEPTH + 0.1]} />
          <meshStandardMaterial
            color="#9e7454"
            map={surfaces?.wood.map}
            bumpMap={surfaces?.wood.bumpMap}
            bumpScale={0.025}
            roughness={0.9}
          />
        </mesh>

        {/* West-side approach ramp connecting Projects zone terrace to the deck */}
        <mesh
          position={[rampCenterX, rampCenterY - 0.12, 0]}
          rotation={[0, 0, rampAngle]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[rampHyp, 0.28, 4.4]} />
          <meshStandardMaterial
            color="#c7a07e"
            map={surfaces?.wood.map}
            bumpMap={surfaces?.wood.bumpMap}
            bumpScale={0.03}
            roughness={0.88}
          />
        </mesh>

        {/* Structural support pilings down into the bank/pool */}
        {SUPPORT_OFFSETS.map(([sx, sz], i) => (
          <group key={`pile-${i}`} position={[sx, -1.9, sz]}>
            <mesh castShadow receiveShadow>
              <cylinderGeometry args={[0.24, 0.28, 3.6, 8]} />
              <meshStandardMaterial
                color="#b09278"
                map={surfaces?.bark.map}
                bumpMap={surfaces?.bark.bumpMap}
                bumpScale={0.04}
                roughness={0.95}
              />
            </mesh>
            {/* Damp moss collar at the waterline */}
            <mesh position={[0, 0.65, 0]} receiveShadow>
              <cylinderGeometry args={[0.27, 0.29, 0.55, 8]} />
              <meshStandardMaterial map={surfaces?.moss} color="#7ea862" roughness={0.95} />
            </mesh>
          </group>
        ))}

        {/* Damp moss cushions along the outer pool-facing deck edge */}
        {[
          [DECK_WIDTH / 2 - 0.45, -3.4, 0.85, 0.24],
          [DECK_WIDTH / 2 - 0.55, 2.8, 0.95, 0.26],
          [DECK_WIDTH / 2 - 0.4, 0.4, 0.72, 0.2],
        ].map(([mx, mz, mr, mh], i) => (
          <mesh
            key={`moss-pad-${i}`}
            position={[mx, 0.02, mz]}
            scale={[1, mh / mr, 1.35]}
            receiveShadow
          >
            <dodecahedronGeometry args={[mr, 1]} />
            <meshStandardMaterial map={surfaces?.moss} color="#82ab64" roughness={0.96} />
          </mesh>
        ))}

        {/* East (waterfall-facing) railing */}
        <group position={[DECK_WIDTH / 2 - 0.18, 0, 0]}>
          <mesh position={[0, RAIL_HEIGHT, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.2, 0.12, DECK_DEPTH - 0.2]} />
            <meshStandardMaterial color="#5c3d28" roughness={0.88} />
          </mesh>
          <mesh position={[0, RAIL_HEIGHT * 0.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.14, 0.09, DECK_DEPTH - 0.3]} />
            <meshStandardMaterial color="#6a462f" roughness={0.88} />
          </mesh>
          {eastBalusters.map((bz, i) => (
            <mesh key={`eb-${i}`} position={[0, RAIL_HEIGHT / 2, bz]} castShadow>
              <boxGeometry args={[0.1, RAIL_HEIGHT, 0.1]} />
              <meshStandardMaterial color="#563823" roughness={0.9} />
            </mesh>
          ))}
        </group>

        {/* North & South railings */}
        {([-1, 1] as const).map((side) => (
          <group key={`side-rail-${side}`} position={[0, 0, side * (DECK_DEPTH / 2 - 0.18)]}>
            <mesh position={[0, RAIL_HEIGHT, 0]} castShadow receiveShadow>
              <boxGeometry args={[DECK_WIDTH - 0.2, 0.12, 0.2]} />
              <meshStandardMaterial color="#5c3d28" roughness={0.88} />
            </mesh>
            <mesh position={[0, RAIL_HEIGHT * 0.5, 0]} castShadow receiveShadow>
              <boxGeometry args={[DECK_WIDTH - 0.3, 0.09, 0.14]} />
              <meshStandardMaterial color="#6a462f" roughness={0.88} />
            </mesh>
            {sideBalusters.map((bx, i) => (
              <mesh key={`sb-${side}-${i}`} position={[bx, RAIL_HEIGHT / 2, 0]} castShadow>
                <boxGeometry args={[0.1, RAIL_HEIGHT, 0.1]} />
                <meshStandardMaterial color="#563823" roughness={0.9} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Four corner lantern posts (ready for Effect #11 emissive + bloom) */}
        {LANTERN_CORNERS.map(([lx, lz], i) => (
          <group key={`lantern-${i}`} position={[lx, 0, lz]}>
            <mesh position={[0, 1.3, 0]} castShadow>
              <boxGeometry args={[POST_SIZE, 2.6, POST_SIZE]} />
              <meshStandardMaterial color="#462f1f" roughness={0.9} />
            </mesh>
            <mesh position={[0, 2.65, 0]} castShadow>
              <coneGeometry args={[0.34, 0.26, 4]} />
              <meshStandardMaterial color="#2f241c" roughness={0.75} metalness={0.35} />
            </mesh>
            <mesh position={[0, 2.38, 0]}>
              <boxGeometry args={[0.26, 0.34, 0.26]} />
              <meshStandardMaterial
                color="#fef3c7"
                emissive="#f59e0b"
                emissiveIntensity={lanternEmissive}
                roughness={0.25}
                toneMapped={false}
              />
            </mesh>
            {dayPhase !== 'day' && (
              <pointLight
                position={[0, 2.38, 0]}
                color="#fbbf24"
                intensity={dayPhase === 'night' ? 3.4 : 1.8}
                distance={10}
                decay={2}
              />
            )}
          </group>
        ))}
      </group>
    </group>
  );
}
