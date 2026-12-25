'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { WATER_LEVEL, worldLiveState } from './worldLiveState';

interface WaterEffectsProps {
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  playerYawRef: React.MutableRefObject<number>;
  visible: boolean;
}

const PARTICLE_COUNT = 90;

interface SplashParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

export default function WaterEffects({ playerPosRef, playerYawRef, visible }: WaterEffectsProps) {
  const pointsRef = useRef<THREE.Points>(null);
  const rippleRef = useRef<THREE.Mesh>(null);
  const lastEntryRef = useRef(0);
  const spawnCursorRef = useRef(0);
  const rippleScaleRef = useRef(0.5);
  const rippleOpacityRef = useRef(0);

  const particlesRef = useRef<SplashParticle[]>(
    Array.from({ length: PARTICLE_COUNT }, () => ({
      x: 0,
      y: -50,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 1,
    }))
  );

  const geometry = useMemo(() => {
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    positions.fill(-50);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  const emitDrop = (x: number, z: number, vx: number, vy: number, vz: number, maxLife: number) => {
    const idx = spawnCursorRef.current % PARTICLE_COUNT;
    spawnCursorRef.current += 1;
    const p = particlesRef.current[idx];
    p.x = x;
    p.y = WATER_LEVEL + 0.08;
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.life = maxLife;
    p.maxLife = maxLife;
  };

  useFrame((_, delta) => {
    if (!visible) return;
    const dt = Math.min(delta, 0.05);
    const px = playerPosRef.current.x;
    const pz = playerPosRef.current.z;
    const yaw = playerYawRef.current;

    // Big splash burst on water entry
    if (worldLiveState.waterEntryCounter !== lastEntryRef.current) {
      lastEntryRef.current = worldLiveState.waterEntryCounter;
      const power = Math.min(1.8, 0.7 + worldLiveState.waterEntrySpeed * 0.08);
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2 + Math.random() * 0.25;
        const speed = (2.2 + Math.random() * 3.4) * power;
        emitDrop(
          px + Math.cos(a) * 1.1,
          pz + Math.sin(a) * 1.1,
          Math.cos(a) * speed,
          (3.4 + Math.random() * 2.8) * power,
          Math.sin(a) * speed,
          0.65 + Math.random() * 0.45
        );
      }
      rippleScaleRef.current = 1.2;
      rippleOpacityRef.current = 0.75;
    }

    // Continuous spray wake while driving through water
    if (worldLiveState.inWater && worldLiveState.speed > 1.2) {
      const sideX = Math.cos(yaw);
      const sideZ = -Math.sin(yaw);
      const backX = Math.sin(yaw);
      const backZ = Math.cos(yaw);
      const intensity = Math.min(1.4, worldLiveState.speed / 12);

      for (const side of [-1, 1]) {
        if (Math.random() < 0.7) {
          emitDrop(
            px + sideX * side * 1.05 + backX * 0.7,
            pz + sideZ * side * 1.05 + backZ * 0.7,
            sideX * side * (1.2 + Math.random() * 1.5) * intensity + backX * 1.2,
            (1.6 + Math.random() * 2.2) * intensity,
            sideZ * side * (1.2 + Math.random() * 1.5) * intensity + backZ * 1.2,
            0.45 + Math.random() * 0.35
          );
        }
      }

      if (rippleOpacityRef.current < 0.25) {
        rippleScaleRef.current = 1.1;
        rippleOpacityRef.current = 0.45;
      }
    }

    // Step active splash droplets under gravity
    const posAttr = pointsRef.current?.geometry.attributes.position as THREE.BufferAttribute | undefined;
    if (posAttr) {
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const p = particlesRef.current[i];
        if (p.life > 0) {
          p.life -= dt;
          p.vy -= 14 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          if (p.y < WATER_LEVEL - 0.2) p.life = 0;
          arr[i * 3] = p.x;
          arr[i * 3 + 1] = p.y;
          arr[i * 3 + 2] = p.z;
        } else {
          arr[i * 3 + 1] = -50;
        }
      }
      posAttr.needsUpdate = true;
    }

    // Expanding surface ripple ring
    if (rippleRef.current) {
      if (rippleOpacityRef.current > 0.01) {
        rippleScaleRef.current += dt * 4.8;
        rippleOpacityRef.current = Math.max(0, rippleOpacityRef.current - dt * 0.85);
        rippleRef.current.visible = true;
        rippleRef.current.position.set(px, WATER_LEVEL + 0.06, pz);
        rippleRef.current.scale.set(rippleScaleRef.current, rippleScaleRef.current, 1);
        const mat = rippleRef.current.material as THREE.MeshBasicMaterial;
        mat.opacity = rippleOpacityRef.current;
      } else {
        rippleRef.current.visible = false;
      }
    }
  });

  return (
    <group visible={visible}>
      <points ref={pointsRef} geometry={geometry}>
        <pointsMaterial
          size={0.34}
          color="#e0f7ff"
          transparent
          opacity={0.85}
          sizeAttenuation
          depthWrite={false}
        />
      </points>
      <mesh ref={rippleRef} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[1.0, 1.35, 32]} />
        <meshBasicMaterial color="#e0f7ff" transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}
