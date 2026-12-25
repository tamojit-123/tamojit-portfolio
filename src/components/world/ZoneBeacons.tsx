'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { useThemeStore } from '@/stores/useThemeStore';
import { useWorldStore } from '@/stores/useWorldStore';
import { WORLD_ZONES } from './worldZones';

interface ZoneBeaconsProps {
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
}

export default function ZoneBeacons({ playerPosRef }: ZoneBeaconsProps) {
  const theme = useThemeStore((state) => state.theme);
  const activeZone = useWorldStore((state) => state.activeZone);
  const lastActiveRef = useRef<string | null>(null);
  const crystalRefs = useRef<Array<THREE.Mesh | null>>([]);
  const isNature = theme === 'nature';

  useFrame((state) => {
    const px = playerPosRef.current.x;
    const pz = playerPosRef.current.z;

    let nearest: string | null = null;
    let nearestDist = Infinity;

    for (const zone of WORLD_ZONES) {
      const dist = Math.hypot(px - zone.position[0], pz - zone.position[1]);
      if (dist <= zone.radius && dist < nearestDist) {
        nearestDist = dist;
        nearest = zone.id;
      }
    }

    // Only write to Zustand store when active zone actually changes
    if (nearest !== lastActiveRef.current) {
      const leavingZone = lastActiveRef.current;
      lastActiveRef.current = nearest;
      const store = useWorldStore.getState();
      // Auto-close the zone popup when driving out of that zone
      if (leavingZone && store.openPanel === leavingZone) {
        store.setOpenPanel(null);
      }
      store.setActiveZone(nearest);
      if (nearest) {
        store.markZoneVisited(nearest);
        if (!store.introActive) {
          store.setOpenPanel(nearest);
        }
      }
    }

    // Gentle hover & rotation on beacon crystals
    const t = state.clock.elapsedTime;
    crystalRefs.current.forEach((mesh, i) => {
      if (!mesh) return;
      mesh.rotation.y = t * 0.9 + i;
      mesh.position.y = 2.0 + Math.sin(t * 2 + i) * 0.25;
    });
  });

  return (
    <group>
      {WORLD_ZONES.map((zone, index) => {
        const color = isNature ? zone.natureColor : zone.tronColor;
        const isActive = activeZone === zone.id;

        return (
          <group
            key={zone.id}
            position={[zone.position[0], zone.elevation, zone.position[1]]}
            onClick={() => useWorldStore.getState().setOpenPanel(zone.id)}
          >
            {/* Outer interaction ring on the ground */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
              <ringGeometry args={[zone.radius - 0.35, zone.radius, 48]} />
              <meshBasicMaterial
                color={color}
                transparent
                opacity={isActive ? 0.95 : 0.45}
              />
            </mesh>

            {/* Subtle inner glow disc */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
              <circleGeometry args={[zone.radius - 0.35, 32]} />
              <meshBasicMaterial
                color={color}
                transparent
                opacity={isActive ? 0.2 : 0.06}
              />
            </mesh>

            {/* Floating crystal beacon */}
            <mesh
              ref={(el) => {
                crystalRefs.current[index] = el;
              }}
              position={[0, 2.0, 0]}
              castShadow
            >
              <octahedronGeometry args={[isActive ? 0.72 : 0.55, 0]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={isActive ? 2.2 : 1.1}
                roughness={0.15}
                metalness={0.6}
                toneMapped={false}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
