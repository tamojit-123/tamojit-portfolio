'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { BallCollider, CuboidCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { Water } from 'three/examples/jsm/objects/Water2.js';
import { deterministicRange } from '@/lib/deterministic';
import { useWorldStore } from '@/stores/useWorldStore';
import { getTerrainHeight } from '../terrainHeight';
import { LAKE_CENTER, WATERFALL_POS } from '../worldObstacles';
import { NATURE_MODEL_PATHS, applyNaturalPalette } from './natureGltf';
import { createDisplacedCliffGeometry } from './proceduralCliff';
import { createPoolFlowMap, createWaterNormalMap } from './proceduralWaterTextures';

const MIST_COUNT = 42;

export default function NatureWater({ visible }: { visible: boolean }) {
  const quality = useWorldStore((state) => state.quality);
  const { scene: bridgeScene } = useGLTF(NATURE_MODEL_PATHS.bridgeWood);
  const lakeMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const fallMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const edgeFoamMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const mistRef = useRef<THREE.Points>(null);

  const lakeY = useMemo(() => {
    const terrainAtLake = getTerrainHeight(LAKE_CENTER.x, LAKE_CENTER.z);
    return Math.max(-1.0, terrainAtLake + 0.35);
  }, []);

  // Reflective Water2 pool with procedural flow map (High: 512, Medium: 256, Low: disabled)
  const reflectivePool = useMemo(() => {
    if (quality === 'low') return null;
    const flowMap = createPoolFlowMap(128);
    const normalMap0 = createWaterNormalMap(13, 128);
    const normalMap1 = createWaterNormalMap(59, 128);
    if (!flowMap || !normalMap0 || !normalMap1) {
      flowMap?.dispose();
      normalMap0?.dispose();
      normalMap1?.dispose();
      return null;
    }

    const size = quality === 'high' ? 512 : 256;
    const geo = new THREE.CircleGeometry(LAKE_CENTER.radius, 48);
    geo.computeBoundingSphere();

    const water = new Water(geo, {
      color: '#48a4bc',
      scale: 2.2,
      flowDirection: new THREE.Vector2(0, -1),
      flowSpeed: 0.045,
      reflectivity: 0.38,
      textureWidth: size,
      textureHeight: size,
      flowMap,
      normalMap0,
      normalMap1,
    });
    water.rotation.x = -Math.PI / 2;
    water.position.set(LAKE_CENTER.x, lakeY + 0.02, LAKE_CENTER.z);
    // Frustum culling pauses planar reflection automatically when the pool is off-screen
    water.frustumCulled = true;

    return { water, geo, flowMap, normalMap0, normalMap1 };
  }, [quality, lakeY]);

  useEffect(() => {
    if (!reflectivePool) return;
    return () => {
      reflectivePool.geo.dispose();
      reflectivePool.flowMap.dispose();
      reflectivePool.normalMap0.dispose();
      reflectivePool.normalMap1.dispose();
      const mat = reflectivePool.water.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => m.dispose());
      } else {
        mat.dispose();
      }
    };
  }, [reflectivePool]);

  const { bridgeClone, bridgeMaterials } = useMemo(() => {
    const clone = bridgeScene.clone(true);
    const materials: THREE.Material[] = [];
    clone.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        const raw = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        if (raw) {
          const mat = raw.clone();
          applyNaturalPalette(mat);
          materials.push(mat);
          obj.material = mat;
        }
      }
    });
    return { bridgeClone: clone, bridgeMaterials: materials };
  }, [bridgeScene]);

  const riverCurve = useMemo(() => {
    const pts = [
      new THREE.Vector3(WATERFALL_POS.x, lakeY + 0.08, WATERFALL_POS.z + 2.5),
      new THREE.Vector3(WATERFALL_POS.x - 1.5, lakeY + 0.06, WATERFALL_POS.z + 10),
      new THREE.Vector3(LAKE_CENTER.x, lakeY + 0.04, LAKE_CENTER.z - 6),
      new THREE.Vector3(LAKE_CENTER.x + 8, lakeY + 0.02, LAKE_CENTER.z + 18),
      new THREE.Vector3(LAKE_CENTER.x + 24, lakeY - 0.1, LAKE_CENTER.z + 40),
    ];
    return new THREE.CatmullRomCurve3(pts);
  }, [lakeY]);

  const mistGeo = useMemo(() => {
    const positions = new Float32Array(MIST_COUNT * 3);
    for (let i = 0; i < MIST_COUNT; i++) {
      positions[i * 3] = WATERFALL_POS.x + deterministicRange(i * 3 + 1, -2.6, 2.6);
      positions[i * 3 + 1] = lakeY + deterministicRange(i * 3 + 2, 0.2, 2.8);
      positions[i * 3 + 3 - 1] = WATERFALL_POS.z + deterministicRange(i * 3 + 3, 0.5, 3.8);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [lakeY]);

  const cliffGeos = useMemo(() => {
    return {
      main: createDisplacedCliffGeometry(6.2, 4, {
        seed: 11,
        amp: 0.26,
        crackAmp: 0.16,
        freq: 0.36,
        squashX: 1.08,
        squashY: 1.02,
        squashZ: 0.88,
        flattenTop: true,
        mossStrength: 0.82,
      }),
      left: createDisplacedCliffGeometry(3.8, 3, {
        seed: 23,
        amp: 0.28,
        crackAmp: 0.15,
        freq: 0.45,
        squashX: 1.05,
        squashY: 0.96,
        squashZ: 0.92,
        flattenTop: true,
        mossStrength: 0.72,
      }),
      right: createDisplacedCliffGeometry(3.8, 3, {
        seed: 37,
        amp: 0.25,
        crackAmp: 0.17,
        freq: 0.44,
        squashX: 1.12,
        squashY: 0.94,
        squashZ: 0.9,
        flattenTop: true,
        mossStrength: 0.76,
      }),
    };
  }, []);

  useEffect(() => {
    return () => {
      mistGeo.dispose();
      cliffGeos.main.dispose();
      cliffGeos.left.dispose();
      cliffGeos.right.dispose();
      for (const mat of bridgeMaterials) {
        mat.dispose();
      }
    };
  }, [mistGeo, cliffGeos, bridgeMaterials]);

  useFrame((state, delta) => {
    if (!visible) return;
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    if (lakeMatRef.current) {
      lakeMatRef.current.roughness = 0.12 + Math.sin(t * 0.9) * 0.03;
    }
    if (fallMatRef.current) {
      fallMatRef.current.opacity = 0.72 + Math.sin(t * 6.5) * 0.1;
    }
    if (edgeFoamMatRef.current) {
      edgeFoamMatRef.current.opacity = 0.36 + Math.sin(t * 2.2) * 0.09;
    }

    // Animate waterfall mist particles rising gently
    const posAttr = mistRef.current?.geometry.attributes.position as THREE.BufferAttribute | undefined;
    if (posAttr) {
      for (let i = 0; i < MIST_COUNT; i++) {
        let py = posAttr.getY(i) + dt * 1.65;
        if (py > lakeY + 3.4) py = lakeY + 0.15;
        posAttr.setY(i, py);
      }
      posAttr.needsUpdate = true;
    }
  });

  // Bridge spanning the river outlet near lake
  const bridgeX = LAKE_CENTER.x + 1;
  const bridgeZ = LAKE_CENTER.z - 12;
  const bridgeY = lakeY + 0.65;

  return (
    <group visible={visible}>
      {/* Solid Rapier bridge deck & waterfall cliff colliders active in Nature theme */}
      {visible && (
        <>
          <RigidBody type="fixed" colliders={false} userData={{ kind: 'ground' }}>
            <CuboidCollider args={[3.6, 0.3, 3.0]} position={[bridgeX, bridgeY, bridgeZ]} />
          </RigidBody>
          <RigidBody type="fixed" colliders={false} restitution={0.25} userData={{ kind: 'obstacle' }}>
            <BallCollider args={[5.4]} position={[WATERFALL_POS.x, lakeY + 4.2, WATERFALL_POS.z - 2.5]} />
            <BallCollider args={[3.3]} position={[WATERFALL_POS.x - 4.5, lakeY + 2.8, WATERFALL_POS.z - 1.6]} />
            <BallCollider args={[3.3]} position={[WATERFALL_POS.x + 4.5, lakeY + 2.8, WATERFALL_POS.z - 1.6]} />
          </RigidBody>
        </>
      )}

      {/* Reflective Water2 alpine pool with flow map (falls back to simple mesh on Low) */}
      {reflectivePool ? (
        <primitive object={reflectivePool.water} />
      ) : (
        <mesh position={[LAKE_CENTER.x, lakeY, LAKE_CENTER.z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[LAKE_CENTER.radius, 40]} />
          <meshStandardMaterial
            ref={lakeMatRef}
            color="#1e7898"
            roughness={0.14}
            metalness={0.55}
            transparent
            opacity={0.86}
          />
        </mesh>
      )}

      {/* Subtle animated edge foam ring along the pool shoreline */}
      <mesh position={[LAKE_CENTER.x, lakeY + 0.04, LAKE_CENTER.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[LAKE_CENTER.radius - 0.9, LAKE_CENTER.radius + 0.15, 48]} />
        <meshBasicMaterial
          ref={edgeFoamMatRef}
          color="#e0f2fe"
          transparent
          opacity={0.38}
          depthWrite={false}
        />
      </mesh>

      {/* Soft shoreline ring */}
      <mesh position={[LAKE_CENTER.x, lakeY - 0.12, LAKE_CENTER.z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[LAKE_CENTER.radius - 0.8, LAKE_CENTER.radius + 2.4, 40]} />
        <meshStandardMaterial color="#bfa57a" roughness={0.95} />
      </mesh>

      {/* Winding valley river stream */}
      <mesh scale={[1, 0.12, 1]}>
        <tubeGeometry args={[riverCurve, 32, 2.6, 8, false]} />
        <meshStandardMaterial
          color="#2889aa"
          roughness={0.16}
          metalness={0.45}
          transparent
          opacity={0.84}
        />
      </mesh>

      {/* Rocky waterfall cliff & cascading water sheet */}
      <group position={[WATERFALL_POS.x, lakeY, WATERFALL_POS.z]}>
        {/* Displaced cracked-rock cliff shelf behind waterfall */}
        <mesh geometry={cliffGeos.main} position={[0, 4.2, -2.5]} castShadow receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.93} metalness={0.04} />
        </mesh>
        <mesh geometry={cliffGeos.left} position={[-4.5, 2.8, -1.6]} castShadow receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.94} metalness={0.04} />
        </mesh>
        <mesh geometry={cliffGeos.right} position={[4.5, 2.8, -1.6]} castShadow receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.94} metalness={0.04} />
        </mesh>

        {/* Falling water sheet */}
        <mesh position={[0, 3.8, 0.85]}>
          <boxGeometry args={[4.4, 7.6, 0.55]} />
          <meshStandardMaterial
            ref={fallMatRef}
            color="#a5f3fc"
            emissive="#38bdf8"
            emissiveIntensity={0.28}
            roughness={0.18}
            metalness={0.25}
            transparent
            opacity={0.78}
          />
        </mesh>

        {/* Base foam ring */}
        <mesh position={[0, 0.14, 1.1]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[3.4, 24]} />
          <meshBasicMaterial color="#e0f2fe" transparent opacity={0.62} />
        </mesh>
      </group>

      {/* Rising waterfall mist */}
      <points ref={mistRef} geometry={mistGeo}>
        <pointsMaterial
          size={0.65}
          color="#e0f2fe"
          transparent
          opacity={0.45}
          sizeAttenuation
          depthWrite={false}
        />
      </points>

      {/* Kenney wooden bridge over river (raw ~1.04 wide, 0.4 tall -> scale 7x) */}
      <primitive
        object={bridgeClone}
        position={[bridgeX, bridgeY - 0.15, bridgeZ]}
        rotation={[0, Math.PI / 2, 0]}
        scale={[7.2, 5.2, 6.2]}
      />
    </group>
  );
}
