'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CylinderCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { getTerrainHeight } from '../terrainHeight';
import { worldLiveState } from '../worldLiveState';

interface PropPos {
  x: number;
  z: number;
}

const NATURE_CRATES: PropPos[] = [
  { x: -13, z: -15 },
  { x: -14.2, z: -15 },
  { x: -13.6, z: -16.2 },
  { x: 14, z: -17 },
  { x: 15.2, z: -17.4 },
  { x: -29, z: 16 },
  { x: -30.2, z: 16.4 },
  { x: -15, z: 21 },
];

const TRON_BOLLARDS: PropPos[] = [
  { x: -4.5, z: -10 },
  { x: 4.5, z: -10 },
  { x: -4.5, z: -20 },
  { x: 4.5, z: -20 },
  { x: 20, z: -4 },
  { x: 28, z: -4 },
  { x: 20, z: 32 },
  { x: 28, z: 32 },
  { x: -18, z: -30 },
  { x: -18, z: -38 },
];

const BOOST_PADS = [
  { x: 0, z: -24, rotY: 0 },
  { x: 34, z: -14, rotY: -1.1 },
  { x: 24, z: 46, rotY: -0.4 },
  { x: -34, z: 28, rotY: 0.9 },
  { x: -36, z: -12, rotY: 1.3 },
  { x: 6, z: 48, rotY: -0.2 },
];

const VILLAGE_CHIMNEYS = [
  { x: -18 + 1.35, z: -18 - 1.2 },
  { x: 18 + 1.35, z: -20 - 1.2 },
  { x: -20 + 1.35, z: 22 - 1.2 },
];

const WINDMILL_POS = { x: -28, z: -28 };

function createSignTexture(text: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = '#3c2413';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 250, 58);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 34);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export default function WorldInteractions({ isNature }: { isNature: boolean }) {
  const windmillBladesRef = useRef<THREE.Group>(null);
  const spireRef = useRef<THREE.Group>(null);
  const shuttleRefA = useRef<THREE.Group>(null);
  const shuttleRefB = useRef<THREE.Group>(null);
  const smokeRefs = useRef<Array<THREE.Group | null>>([]);
  const lastPadHitRef = useRef(0);

  const windmillY = useMemo(() => getTerrainHeight(WINDMILL_POS.x, WINDMILL_POS.z), []);
  const signTextures = useMemo(
    () => [
      { label: 'ABOUT ->', tex: createSignTexture('ABOUT  →'), y: 2.8, rotY: 0.0 },
      { label: 'LAKE ->', tex: createSignTexture('LAKE  →'), y: 2.35, rotY: -1.1 },
      { label: 'CAMP ->', tex: createSignTexture('CAMP  →'), y: 1.9, rotY: 2.15 },
      { label: 'PROJECTS ->', tex: createSignTexture('PROJECTS  →'), y: 1.45, rotY: -2.4 },
    ],
    []
  );

  useEffect(() => {
    return () => {
      for (const s of signTextures) {
        s.tex.dispose();
      }
    };
  }, [signTextures]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;

    // Spin wooden windmill sails in Nature mode
    if (isNature && windmillBladesRef.current) {
      windmillBladesRef.current.rotation.z = t * 0.85;
    }

    // Gentle rising chimney smoke puffs from village cottages
    if (isNature) {
      for (let i = 0; i < smokeRefs.current.length; i++) {
        const grp = smokeRefs.current[i];
        if (!grp) continue;
        grp.children.forEach((puff, pIdx) => {
          const cycle = (t * 0.45 + i * 0.37 + pIdx * 0.33) % 1;
          puff.position.y = cycle * 6.5;
          puff.position.x = Math.sin(t * 0.8 + pIdx) * cycle * 1.4;
          const sc = 0.55 + cycle * 1.1;
          puff.scale.set(sc, sc, sc);
          const mat = (puff as THREE.Mesh).material as THREE.MeshBasicMaterial;
          mat.opacity = (1 - cycle) * 0.38;
        });
      }
    }

    // Rotate Tron central holographic compass spire
    if (!isNature && spireRef.current) {
      spireRef.current.rotation.y = t * 0.9;
    }

    // Glide Tron shuttle pods back and forth along elevated light-tracks
    if (!isNature) {
      if (shuttleRefA.current) {
        shuttleRefA.current.position.x = Math.sin(t * 0.32) * 58;
      }
      if (shuttleRefB.current) {
        shuttleRefB.current.position.z = Math.cos(t * 0.28) * 62;
      }
    }

    // Boost pad trigger check against live player coordinates (with 1.4s cooldown)
    const nowMs = performance.now();
    if (nowMs - lastPadHitRef.current > 1400) {
      const px = worldLiveState.playerX;
      const pz = worldLiveState.playerZ;
      for (const pad of BOOST_PADS) {
        if (Math.hypot(px - pad.x, pz - pad.z) < 3.4) {
          lastPadHitRef.current = nowMs;
          worldLiveState.boostPadCounter += 1;
          worldLiveState.boostPadActiveUntil = nowMs + 1100;
          break;
        }
      }
    }
  });

  return (
    <group>
      {/* === Speed Boost Pads (Both Themes) === */}
      {BOOST_PADS.map((pad, i) => {
        const py = getTerrainHeight(pad.x, pad.z) + 0.08;
        return (
          <group key={`pad-${i}`} position={[pad.x, py, pad.z]} rotation={[0, pad.rotY, 0]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[3.6, 5.4]} />
              <meshBasicMaterial
                color={isNature ? '#facc15' : '#00f5ff'}
                transparent
                opacity={isNature ? 0.55 : 0.72}
                toneMapped={!isNature}
              />
            </mesh>
            {[-1.2, 0, 1.2].map((oz, ci) => (
              <mesh key={`chev-${ci}`} position={[0, 0.04, oz]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.7, 0.95, 3]} />
                <meshBasicMaterial
                  color={isNature ? '#fef08a' : '#ffffff'}
                  toneMapped={false}
                />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* === NATURE INTERACTIVE PROPS & LANDMARKS === */}
      <group visible={isNature}>
        {/* Knockable wooden crates near village & campsite */}
        {isNature &&
          NATURE_CRATES.map((c, i) => {
            const cy = getTerrainHeight(c.x, c.z) + 0.65;
            return (
              <RigidBody
                key={`crate-${i}`}
                position={[c.x, cy, c.z]}
                colliders="cuboid"
                mass={0.4}
                restitution={0.35}
                friction={0.6}
                userData={{ kind: 'obstacle' }}
              >
                <mesh castShadow receiveShadow>
                  <boxGeometry args={[1.1, 1.1, 1.1]} />
                  <meshStandardMaterial
                    color={i % 2 === 0 ? '#9c6644' : '#7f4f24'}
                    roughness={0.88}
                  />
                </mesh>
              </RigidBody>
            );
          })}

        {/* Central wooden directional trail signpost */}
        <group position={[5.8, getTerrainHeight(5.8, -5.2), -5.2]}>
          <mesh position={[0, 1.6, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.16, 3.2, 6]} />
            <meshStandardMaterial color="#4e3422" roughness={0.92} />
          </mesh>
          {signTextures.map((s) => (
            <mesh key={s.label} position={[0, s.y, 0]} rotation={[0, s.rotY, 0]} castShadow>
              <boxGeometry args={[1.8, 0.36, 0.08]} />
              <meshStandardMaterial map={s.tex} roughness={0.85} />
            </mesh>
          ))}
        </group>

        {/* Spinning hillside wooden windmill with solid base collider */}
        {isNature && (
          <RigidBody type="fixed" colliders={false} restitution={0.25} userData={{ kind: 'obstacle' }}>
            <CylinderCollider
              args={[4.2, 2.3]}
              position={[WINDMILL_POS.x, windmillY + 4.2, WINDMILL_POS.z]}
            />
          </RigidBody>
        )}
        <group position={[WINDMILL_POS.x, windmillY, WINDMILL_POS.z]} rotation={[0, 0.55, 0]}>
          <mesh position={[0, 4.2, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[1.6, 2.5, 8.4, 8]} />
            <meshStandardMaterial color="#c8b69b" roughness={0.92} />
          </mesh>
          <mesh position={[0, 9.4, 0]} castShadow>
            <coneGeometry args={[2.1, 2.4, 8]} />
            <meshStandardMaterial color="#7c3f2c" roughness={0.86} />
          </mesh>
          <group ref={windmillBladesRef} position={[0, 7.6, 1.95]}>
            {[0, 1, 2, 3].map((b) => (
              <group key={`blade-${b}`} rotation={[0, 0, (b * Math.PI) / 2]}>
                <mesh position={[0, 2.5, 0]} castShadow>
                  <boxGeometry args={[0.26, 4.8, 0.14]} />
                  <meshStandardMaterial color="#5c3a21" roughness={0.9} />
                </mesh>
                <mesh position={[0.42, 2.8, 0.06]}>
                  <boxGeometry args={[0.72, 3.6, 0.05]} />
                  <meshStandardMaterial color="#f5ebe0" roughness={0.95} />
                </mesh>
              </group>
            ))}
          </group>
        </group>

        {/* Village cottage chimney smoke wisps */}
        {VILLAGE_CHIMNEYS.map((ch, i) => (
          <group
            key={`smoke-${i}`}
            ref={(el) => {
              smokeRefs.current[i] = el;
            }}
            position={[ch.x, getTerrainHeight(ch.x, ch.z) + 6.2, ch.z]}
          >
            {[0, 1, 2].map((p) => (
              <mesh key={`puff-${p}`}>
                <sphereGeometry args={[0.55, 8, 8]} />
                <meshBasicMaterial color="#e2e8f0" transparent opacity={0.3} depthWrite={false} />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* === TRON INTERACTIVE PROPS & MOVING LANDMARKS === */}
      <group visible={!isNature}>
        {/* Knockable glowing traffic bollards lining boulevards */}
        {!isNature &&
          TRON_BOLLARDS.map((b, i) => {
            const by = getTerrainHeight(b.x, b.z) + 0.85;
            return (
              <RigidBody
                key={`bollard-${i}`}
                position={[b.x, by, b.z]}
                colliders="cuboid"
                mass={0.28}
                restitution={0.5}
                friction={0.4}
                userData={{ kind: 'obstacle' }}
              >
                <mesh>
                  <cylinderGeometry args={[0.22, 0.34, 1.5, 8]} />
                  <meshStandardMaterial
                    color="#0a162e"
                    emissive={i % 2 === 0 ? '#00f5ff' : '#ff6b1a'}
                    emissiveIntensity={1.6}
                    toneMapped={false}
                  />
                </mesh>
              </RigidBody>
            );
          })}

        {/* Rotating central holographic compass spire */}
        <group ref={spireRef} position={[0, 12.5, 0]}>
          <mesh>
            <octahedronGeometry args={[1.6, 0]} />
            <meshBasicMaterial color="#00f5ff" wireframe toneMapped={false} />
          </mesh>
          <mesh>
            <torusGeometry args={[2.6, 0.1, 8, 32]} />
            <meshBasicMaterial color="#ff6b1a" toneMapped={false} />
          </mesh>
        </group>

        {/* Elevated monorail light tracks & moving shuttle pods */}
        <group position={[0, 18.5, -52]}>
          <mesh>
            <boxGeometry args={[130, 0.25, 0.45]} />
            <meshBasicMaterial color="#00f5ff" transparent opacity={0.45} toneMapped={false} />
          </mesh>
          <group ref={shuttleRefA}>
            <mesh>
              <boxGeometry args={[6.4, 1.2, 1.6]} />
              <meshStandardMaterial color="#0b152a" metalness={0.92} roughness={0.18} />
            </mesh>
            <mesh position={[0, 0.2, 0.85]}>
              <boxGeometry args={[5.8, 0.32, 0.1]} />
              <meshBasicMaterial color="#00f5ff" toneMapped={false} />
            </mesh>
          </group>
        </group>
        <group position={[-42, 16.5, 0]}>
          <mesh>
            <boxGeometry args={[0.45, 0.25, 136]} />
            <meshBasicMaterial color="#ff6b1a" transparent opacity={0.45} toneMapped={false} />
          </mesh>
          <group ref={shuttleRefB}>
            <mesh>
              <boxGeometry args={[1.6, 1.2, 6.4]} />
              <meshStandardMaterial color="#0b152a" metalness={0.92} roughness={0.18} />
            </mesh>
            <mesh position={[0.85, 0.2, 0]}>
              <boxGeometry args={[0.1, 0.32, 5.8]} />
              <meshBasicMaterial color="#ff6b1a" toneMapped={false} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
