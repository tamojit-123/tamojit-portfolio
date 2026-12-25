'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, HeightfieldCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { useThemeStore } from '@/stores/useThemeStore';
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

const TRON_GRID_VERTEX = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const TRON_GRID_FRAGMENT = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldPos;

  float gridLine(vec2 coord, float spacing, float width) {
    vec2 g = abs(fract(coord / spacing - 0.5) - 0.5) / fwidth(coord / spacing);
    float line = min(g.x, g.y);
    return 1.0 - min(line / width, 1.0);
  }

  void main() {
    vec2 uv = vWorldPos.xz;
    float minor = gridLine(uv, 4.0, 1.15);
    float major = gridLine(uv, 20.0, 1.8);

    float dist = length(uv);
    float fade = 1.0 - smoothstep(105.0, 220.0, dist);
    float pulse = 0.5 + 0.5 * sin(dist * 0.09 - uTime * 2.1);
    float pulseRing = smoothstep(0.92, 1.0, pulse) * 0.35;

    vec3 baseColor = vec3(0.015, 0.03, 0.075);
    vec3 cyanGlow = vec3(0.0, 0.92, 1.0);
    vec3 orangeAccent = vec3(1.0, 0.42, 0.08);
    float heightTint = smoothstep(0.0, 8.0, vWorldPos.y) * 0.2;

    float axisHint = smoothstep(0.65, 0.0, min(abs(uv.x), abs(uv.y)));

    vec3 color = baseColor;
    color += cyanGlow * (minor * 0.16 + major * 0.6 + heightTint) * fade;
    color += cyanGlow * pulseRing * fade;
    color += orangeAccent * axisHint * 0.35 * fade;

    gl_FragColor = vec4(color, 1.0);
  }
`;

export default function Terrain() {
  const theme = useThemeStore((state) => state.theme);
  const isNature = theme === 'nature';

  const { heightfieldData, terrainGeometry, roadCurves, natureRoadCurves } = useMemo(() => {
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

    const curves = WORLD_ZONES.map((_, i) => {
      const pts = getRoadPoints(i, 24).map(([x, y, z]) => new THREE.Vector3(x, y + 0.08, z));
      return new THREE.CatmullRomCurve3(pts);
    });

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
      roadCurves: curves,
      natureRoadCurves: natCurves,
    };
  }, []);

  const tronMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: TRON_GRID_VERTEX,
      fragmentShader: TRON_GRID_FRAGMENT,
      side: THREE.FrontSide,
    });
  }, []);
  const tronMatRef = useRef<THREE.ShaderMaterial | null>(null);

  useEffect(() => {
    tronMatRef.current = tronMaterial;
    return () => {
      tronMatRef.current = null;
      terrainGeometry.dispose();
      tronMaterial.dispose();
    };
  }, [terrainGeometry, tronMaterial]);

  useFrame((state) => {
    if (!isNature && tronMatRef.current) {
      tronMatRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  // Landmark coordinates along north road
  const tunnelY = getTerrainHeight(0, -34);
  const rampY = getTerrainHeight(30, -14);
  const lookoutY = getTerrainHeight(-52, -48);

  return (
    <group>
      {/* Persistent 300×300 Rapier HeightfieldCollider — zero artificial boundary walls! */}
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

      {/* Nature open-world island visual */}
      <group visible={isNature}>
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

      {/* Tron endless neon grid visual */}
      <group visible={!isNature}>
        <mesh geometry={terrainGeometry} material={tronMaterial} receiveShadow />

        {/* Infinite-feeling outer horizon plane */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.5, 0]}>
          <circleGeometry args={[520, 48]} />
          <meshBasicMaterial color="#030712" />
        </mesh>

        {/* Glowing center spawn ring */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
          <ringGeometry args={[5.5, 6.2, 48]} />
          <meshBasicMaterial color="#00f5ff" transparent opacity={0.85} />
        </mesh>

        {/* Curved glowing road ribbons to all 6 zones */}
        {roadCurves.map((curve, i) => (
          <mesh key={i}>
            <tubeGeometry args={[curve, 32, 0.22, 6, false]} />
            <meshBasicMaterial color={i % 2 === 0 ? '#00f5ff' : '#ff6b1a'} transparent opacity={0.65} />
          </mesh>
        ))}

        {/* Neon jump ramp */}
        <mesh position={[30, rampY + 1.15, -14]} rotation={[0.24, -0.42, 0]}>
          <boxGeometry args={[6.4, 0.7, 12.4]} />
          <meshStandardMaterial
            color="#071226"
            emissive="#00f5ff"
            emissiveIntensity={1.1}
            roughness={0.2}
            metalness={0.9}
          />
        </mesh>

        {/* Neon tunnel arches along the north highway */}
        {[-28, -34, -40].map((tz) => (
          <mesh key={tz} position={[0, getTerrainHeight(0, tz), tz]}>
            <torusGeometry args={[5.4, 0.24, 10, 32, Math.PI]} />
            <meshStandardMaterial
              color="#00f5ff"
              emissive="#00f5ff"
              emissiveIntensity={1.8}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
