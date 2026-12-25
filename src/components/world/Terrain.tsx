'use client';

import { useEffect, useMemo } from 'react';
import { CuboidCollider, HeightfieldCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import {
  buildHeightfieldData,
  getDistanceToRoad,
  getRoadPoints,
  getTerrainHeight,
  HEIGHTFIELD_SEGMENTS,
  WORLD_SIZE,
} from './terrainHeight';
import { WORLD_ZONES } from './worldZones';

export { WORLD_HALF_SIZE } from './terrainHeight';

export default function Terrain() {
  const { heightfieldData, terrainGeometry, natureRoadCurves } = useMemo(() => {
    const heights = buildHeightfieldData();

    const geo = new THREE.PlaneGeometry(
      WORLD_SIZE,
      WORLD_SIZE,
      HEIGHTFIELD_SEGMENTS,
      HEIGHTFIELD_SEGMENTS
    );
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const col = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const vy = getTerrainHeight(vx, vz);
      pos.setY(i, vy);

      const roadDist = getDistanceToRoad(vx, vz);
      if (roadDist < 3.6) {
        col.set('#8d7b5d'); // Warm dirt trail
      } else if (vy < -0.8) {
        col.set('#c4a97d'); // Coastal sand
      } else if (vy < 1.8) {
        col.set('#376f42'); // Lush valley grass
      } else if (vy < 4.5) {
        col.set('#467a44'); // Sunlit meadow
      } else {
        col.set('#6c756b'); // Rocky hillside
      }
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    // Nature dirt road ribbons begin at the outer edge of the stone spawn plaza
    // and compensate for the vertical squash scale so every road hugs real hills.
    const natureRoadYScale = 0.014;
    const natCurves = WORLD_ZONES.map((_, i) => {
      const pts = getRoadPoints(i, 28)
        .filter(([x, , z]) => Math.hypot(x, z) >= 5.8)
        .map(([x, y, z]) => new THREE.Vector3(x, (y + 0.015) / natureRoadYScale, z));
      return new THREE.CatmullRomCurve3(pts);
    });

    return {
      heightfieldData: heights,
      terrainGeometry: geo,
      natureRoadCurves: natCurves,
    };
  }, []);

  useEffect(() => {
    return () => {
      terrainGeometry.dispose();
    };
  }, [terrainGeometry]);

  const tunnelY = getTerrainHeight(0, -34);
  const rampY = getTerrainHeight(30, -14);
  const lookoutY = getTerrainHeight(-52, -48);

  return (
    <group>
      {/* Persistent 300×300 Rapier HeightfieldCollider — zero artificial boundary walls */}
      <RigidBody type="fixed" colliders={false} friction={0.9} restitution={0.05} userData={{ kind: 'ground' }}>
        <HeightfieldCollider
          args={[
            HEIGHTFIELD_SEGMENTS,
            HEIGHTFIELD_SEGMENTS,
            Array.from(heightfieldData),
            { x: WORLD_SIZE, y: 1, z: WORLD_SIZE },
          ]}
        />
        {/* Solid jump ramp along NE ridge */}
        <CuboidCollider
          args={[3.2, 0.35, 6.2]}
          position={[30, rampY + 1.15, -14]}
          rotation={[0.24, -0.42, 0]}
        />
      </RigidBody>

      <mesh geometry={terrainGeometry} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.95} metalness={0.0} />
      </mesh>

      {/* Ocean water extending far to the horizon */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.4, 0]}>
        <circleGeometry args={[520, 48]} />
        <meshStandardMaterial color="#1d5f7a" roughness={0.22} metalness={0.35} transparent opacity={0.9} />
      </mesh>

      {/* Center stone spawn plaza */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]} receiveShadow>
        <circleGeometry args={[6.5, 36]} />
        <meshStandardMaterial color="#8f7e63" roughness={0.92} />
      </mesh>

      {/* Visible sculpted dirt/stone road ribbons connecting outer plaza edge to all 6 zones */}
      {natureRoadCurves.map((curve, i) => (
        <mesh key={`nat-road-${i}`} scale={[1, 0.014, 1]} receiveShadow>
          <tubeGeometry args={[curve, 36, 2.5, 6, false]} />
          <meshStandardMaterial color="#9e8765" roughness={0.96} />
        </mesh>
      ))}

      {/* Wooden jump ramp */}
      <mesh position={[30, rampY + 1.15, -14]} rotation={[0.24, -0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[6.4, 0.7, 12.4]} />
        <meshStandardMaterial color="#6e482c" roughness={0.85} />
      </mesh>

      {/* Elevated mountain lookout platform */}
      <group position={[-52, lookoutY, -48]}>
        <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[10, 0.45, 10]} />
          <meshStandardMaterial color="#6a462d" roughness={0.9} />
        </mesh>
        {[
          [-4.4, 0.75, -4.4],
          [4.4, 0.75, -4.4],
          [-4.4, 0.75, 4.4],
          [4.4, 0.75, 4.4],
        ].map(([px, py, pz], idx) => (
          <mesh key={idx} position={[px, py, pz]} castShadow>
            <boxGeometry args={[0.45, 1.8, 0.45]} />
            <meshStandardMaterial color="#4a3120" roughness={0.9} />
          </mesh>
        ))}
      </group>

      {/* Wooden trail bridge arch over the north path */}
      <group position={[0, tunnelY, -34]}>
        <mesh position={[-4.5, 2.2, 0]} castShadow>
          <boxGeometry args={[0.6, 4.4, 0.6]} />
          <meshStandardMaterial color="#4a3120" roughness={0.9} />
        </mesh>
        <mesh position={[4.5, 2.2, 0]} castShadow>
          <boxGeometry args={[0.6, 4.4, 0.6]} />
          <meshStandardMaterial color="#4a3120" roughness={0.9} />
        </mesh>
        <mesh position={[0, 4.4, 0]} castShadow>
          <boxGeometry args={[10.2, 0.55, 1.2]} />
          <meshStandardMaterial color="#5e3d28" roughness={0.9} />
        </mesh>
      </group>
    </group>
  );
}
