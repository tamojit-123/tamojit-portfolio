'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { deterministicRange } from '@/lib/deterministic';
import { TRON_TOWERS } from '../worldObstacles';
import { WORLD_ZONES } from '../worldZones';

const DRONE_COUNT = 8;
const DATA_STREAM_COUNT = 24;

interface DroneSpec {
  centerX: number;
  centerZ: number;
  radius: number;
  height: number;
  speed: number;
  phase: number;
  color: string;
}

function createBillboardTexture(label: string, accent: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Translucent dark holo backing
    ctx.fillStyle = 'rgba(4, 12, 28, 0.72)';
    ctx.fillRect(8, 8, canvas.width - 16, canvas.height - 16);

    // Crisp neon outer border
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

    // Subtle horizontal scanlines
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    for (let y = 16; y < canvas.height - 16; y += 8) {
      ctx.fillRect(14, y, canvas.width - 28, 2);
    }

    // Small tech eyebrow
    ctx.fillStyle = accent;
    ctx.font = 'bold 22px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SECTOR // LINK', canvas.width / 2, 62);

    // Main zone title
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText(label.toUpperCase(), canvas.width / 2, 132);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export default function TronMegacity({ visible }: { visible: boolean }) {
  const droneRefs = useRef<Array<THREE.Group | null>>([]);
  const streamRefs = useRef<Array<THREE.Mesh | null>>([]);
  const plazaPulseRef = useRef<THREE.Mesh>(null);

  const billboards = useMemo(() => {
    return WORLD_ZONES.map((zone) => {
      const [x, z] = zone.position;
      const dist = Math.hypot(x, z);
      const dirX = x / Math.max(1, dist);
      const dirZ = z / Math.max(1, dist);
      // Place floating holographic sign partway down each corridor, facing spawn
      const bx = x - dirX * 14;
      const bz = z - dirZ * 14;
      const yaw = Math.atan2(-bx, -bz);
      return {
        id: zone.id,
        label: zone.shortLabel,
        accent: zone.tronColor,
        x: bx,
        y: zone.elevation + 10.5,
        z: bz,
        yaw,
        texture: createBillboardTexture(zone.shortLabel, zone.tronColor),
      };
    });
  }, []);

  const drones = useMemo<DroneSpec[]>(() => {
    return Array.from({ length: DRONE_COUNT }, (_, i) => {
      const zone = WORLD_ZONES[i % WORLD_ZONES.length];
      return {
        centerX: zone.position[0] * (i < 6 ? 1 : 0.2),
        centerZ: zone.position[1] * (i < 6 ? 1 : 0.2),
        radius: deterministicRange(i * 4 + 11, 7, 15),
        height: zone.elevation + deterministicRange(i * 4 + 12, 9.5, 16),
        speed: deterministicRange(i * 4 + 13, 0.35, 0.62),
        phase: deterministicRange(i * 4 + 14, 0, Math.PI * 2),
        color: i % 3 === 0 ? '#ff6b1a' : '#00f5ff',
      };
    });
  }, []);

  const dataStreams = useMemo(() => {
    return Array.from({ length: DATA_STREAM_COUNT }, (_, i) => {
      const tower = TRON_TOWERS[(i * 4) % TRON_TOWERS.length];
      const h = tower.h * 1.45;
      return {
        x: tower.x + (i % 2 === 0 ? tower.w * 0.72 : -tower.w * 0.72),
        z: tower.z,
        baseY: tower.y,
        maxH: h,
        speed: deterministicRange(i * 3 + 70, 5.5, 12.0),
        phase: deterministicRange(i * 3 + 71, 0, 20),
        color: i % 3 === 0 ? '#ff6b1a' : '#00f5ff',
      };
    });
  }, []);

  useEffect(() => {
    return () => {
      for (const b of billboards) {
        b.texture.dispose();
      }
    };
  }, [billboards]);

  useFrame((state) => {
    if (!visible) return;
    const t = state.clock.elapsedTime;

    // Orbiting recon patrol drones
    for (let i = 0; i < drones.length; i++) {
      const grp = droneRefs.current[i];
      if (!grp) continue;
      const d = drones[i];
      const ang = t * d.speed + d.phase;
      grp.position.set(
        d.centerX + Math.cos(ang) * d.radius,
        d.height + Math.sin(t * 2.1 + d.phase) * 0.6,
        d.centerZ + Math.sin(ang) * d.radius
      );
      grp.rotation.y = -ang;
    }

    // Rising vertical data-stream pulses up skyscrapers
    for (let i = 0; i < dataStreams.length; i++) {
      const mesh = streamRefs.current[i];
      if (!mesh) continue;
      const s = dataStreams[i];
      const yOffset = ((t * s.speed + s.phase) % Math.max(8, s.maxH));
      mesh.position.y = s.baseY + yOffset;
    }

    // Expanding energy ring at central spawn plaza
    if (plazaPulseRef.current) {
      const cycle = (t * 0.42) % 1;
      const scale = 1 + cycle * 4.5;
      plazaPulseRef.current.scale.set(scale, scale, 1);
      const mat = plazaPulseRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - cycle) * 0.55;
    }
  });

  return (
    <group visible={visible}>
      {/* Floating holographic destination billboards */}
      {billboards.map((b) => (
        <group key={b.id} position={[b.x, b.y, b.z]} rotation={[0, b.yaw, 0]}>
          <mesh>
            <planeGeometry args={[12.5, 4.7]} />
            <meshBasicMaterial
              map={b.texture}
              transparent
              opacity={0.92}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>
          {/* Twin vertical energy projection beams anchoring the sign */}
          <mesh position={[-5.2, -5.2, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 9.6, 6]} />
            <meshBasicMaterial color={b.accent} transparent opacity={0.4} toneMapped={false} />
          </mesh>
          <mesh position={[5.2, -5.2, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 9.6, 6]} />
            <meshBasicMaterial color={b.accent} transparent opacity={0.4} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Vertical animated data-stream light pulses climbing skyscrapers */}
      {dataStreams.map((s, i) => (
        <mesh
          key={`stream-${i}`}
          ref={(el) => {
            streamRefs.current[i] = el;
          }}
          position={[s.x, s.baseY + 4, s.z]}
        >
          <boxGeometry args={[0.22, 4.2, 0.22]} />
          <meshBasicMaterial color={s.color} toneMapped={false} />
        </mesh>
      ))}

      {/* Pulsing energy wave radiating from central plaza */}
      <mesh ref={plazaPulseRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, 0]}>
        <ringGeometry args={[5.4, 5.9, 48]} />
        <meshBasicMaterial color="#00f5ff" transparent opacity={0.5} toneMapped={false} />
      </mesh>

      {/* Orbiting futuristic recon patrol drones with scanner cones */}
      {drones.map((d, i) => (
        <group
          key={`drone-${i}`}
          ref={(el) => {
            droneRefs.current[i] = el;
          }}
        >
          {/* Central ring chassis */}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.1, 0.18, 8, 20]} />
            <meshStandardMaterial color="#0b152a" metalness={0.95} roughness={0.18} />
          </mesh>
          {/* Glowing core eye */}
          <mesh>
            <sphereGeometry args={[0.42, 12, 12]} />
            <meshBasicMaterial color={d.color} toneMapped={false} />
          </mesh>
          {/* Twin thruster pods */}
          <mesh position={[-1.25, 0, 0]}>
            <boxGeometry args={[0.35, 0.28, 0.85]} />
            <meshStandardMaterial color="#0f1d38" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[1.25, 0, 0]}>
            <boxGeometry args={[0.35, 0.28, 0.85]} />
            <meshStandardMaterial color="#0f1d38" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* Soft downward translucent scanner cone */}
          <mesh position={[0, -4.5, 0]}>
            <coneGeometry args={[2.8, 8.6, 16, 1, true]} />
            <meshBasicMaterial
              color={d.color}
              transparent
              opacity={0.09}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
