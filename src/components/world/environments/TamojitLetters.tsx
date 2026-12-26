'use client';

import { useEffect, useMemo } from 'react';
import { RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { useGameStore } from '@/stores/useGameStore';
import { getTerrainHeight } from '../terrainHeight';

const LETTERS = ['T', 'A', 'M', 'O', 'J', 'I', 'T'];
const BASE_Z = 26;
const SPACING = 2.6;

function createLetterTexture(letter: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(0, 0, 256, 320);
    ctx.strokeStyle = '#d4a373';
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, 236, 300);

    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 180px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter, 128, 170);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export default function TamojitLetters() {
  const unlockAchievement = useGameStore((state) => state.unlockAchievement);

  const textures = useMemo(() => LETTERS.map((ch) => createLetterTexture(ch)), []);

  useEffect(() => {
    return () => {
      for (const tex of textures) {
        tex.dispose();
      }
    };
  }, [textures]);

  return (
    <group>
      {LETTERS.map((ch, i) => {
        const x = (i - (LETTERS.length - 1) / 2) * SPACING;
        const y = getTerrainHeight(x, BASE_Z) + 1.55;
        return (
          <RigidBody
            key={`letter-${ch}-${i}`}
            position={[x, y, BASE_Z]}
            colliders="cuboid"
            mass={0.45}
            restitution={0.45}
            friction={0.5}
            userData={{ kind: 'obstacle' }}
            onCollisionEnter={({ other }) => {
              const kind = (other.rigidBodyObject?.userData as { kind?: string } | undefined)?.kind;
              if (kind !== 'ground') {
                unlockAchievement('letter-wrecker');
              }
            }}
          >
            <mesh castShadow receiveShadow>
              <boxGeometry args={[1.9, 2.8, 0.85]} />
              <meshStandardMaterial map={textures[i]} color="#ffffff" roughness={0.85} metalness={0.05} />
            </mesh>
          </RigidBody>
        );
      })}
    </group>
  );
}
