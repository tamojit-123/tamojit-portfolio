'use client';

import { useEffect, useMemo } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { useThemeStore } from '@/stores/useThemeStore';

export const WORLD_HALF_SIZE = 60;
const WORLD_SIZE = WORLD_HALF_SIZE * 2;
const WALL_HEIGHT = 4;
const WALL_THICKNESS = 1;

const TRON_GRID_VERTEX = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const TRON_GRID_FRAGMENT = /* glsl */ `
  varying vec3 vWorldPos;

  float gridLine(vec2 coord, float spacing, float width) {
    vec2 g = abs(fract(coord / spacing - 0.5) - 0.5) / fwidth(coord / spacing);
    float line = min(g.x, g.y);
    return 1.0 - min(line / width, 1.0);
  }

  void main() {
    vec2 uv = vWorldPos.xz;
    float minor = gridLine(uv, 2.0, 1.1);
    float major = gridLine(uv, 10.0, 1.6);

    float dist = length(uv);
    float fade = 1.0 - smoothstep(28.0, 62.0, dist);

    vec3 baseColor = vec3(0.02, 0.035, 0.08);
    vec3 cyanGlow = vec3(0.0, 0.92, 1.0);
    vec3 orangeAccent = vec3(1.0, 0.42, 0.08);

    float axisHint = smoothstep(0.35, 0.0, min(abs(uv.x), abs(uv.y)));

    vec3 color = baseColor;
    color += cyanGlow * minor * 0.22 * fade;
    color += cyanGlow * major * 0.68 * fade;
    color += orangeAccent * axisHint * 0.45 * fade;

    gl_FragColor = vec4(color, 1.0);
  }
`;

export default function Terrain() {
  const theme = useThemeStore((state) => state.theme);
  const isNature = theme === 'nature';

  const tronMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: TRON_GRID_VERTEX,
      fragmentShader: TRON_GRID_FRAGMENT,
      side: THREE.FrontSide,
    });
  }, []);

  useEffect(() => {
    return () => {
      tronMaterial.dispose();
    };
  }, [tronMaterial]);

  return (
    <group>
      {/* Persistent ground collider — tagged so collisions ignore resting on floor */}
      <RigidBody type="fixed" colliders={false} friction={0.9} restitution={0.05} userData={{ kind: 'ground' }}>
        <CuboidCollider args={[WORLD_HALF_SIZE, 0.5, WORLD_HALF_SIZE]} position={[0, -0.5, 0]} />
      </RigidBody>

      {/* Boundary walls — tagged separately so hitting perimeter triggers thud & haptics */}
      <RigidBody type="fixed" colliders={false} restitution={0.2} userData={{ kind: 'wall' }}>
        <CuboidCollider
          args={[WORLD_HALF_SIZE, WALL_HEIGHT, WALL_THICKNESS]}
          position={[0, WALL_HEIGHT, -WORLD_HALF_SIZE]}
        />
        <CuboidCollider
          args={[WORLD_HALF_SIZE, WALL_HEIGHT, WALL_THICKNESS]}
          position={[0, WALL_HEIGHT, WORLD_HALF_SIZE]}
        />
        <CuboidCollider
          args={[WALL_THICKNESS, WALL_HEIGHT, WORLD_HALF_SIZE]}
          position={[-WORLD_HALF_SIZE, WALL_HEIGHT, 0]}
        />
        <CuboidCollider
          args={[WALL_THICKNESS, WALL_HEIGHT, WORLD_HALF_SIZE]}
          position={[WORLD_HALF_SIZE, WALL_HEIGHT, 0]}
        />
      </RigidBody>

      {/* Nature ground visual */}
      <group visible={isNature}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[WORLD_SIZE + 40, WORLD_SIZE + 40]} />
          <meshStandardMaterial color="#2f5d3a" roughness={0.95} metalness={0.0} />
        </mesh>
        {/* Subtle dirt/sand clearing ring at origin */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} receiveShadow>
          <ringGeometry args={[3.5, 8.5, 48]} />
          <meshStandardMaterial color="#5f6b47" roughness={1} metalness={0} />
        </mesh>
        {/* Stone plaza center marker */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
          <circleGeometry args={[3.5, 32]} />
          <meshStandardMaterial color="#736a58" roughness={0.9} metalness={0.05} />
        </mesh>
        {/* Simple wooden boundary markers on the perimeter */}
        {[
          [0, -WORLD_HALF_SIZE + 1],
          [0, WORLD_HALF_SIZE - 1],
          [-WORLD_HALF_SIZE + 1, 0],
          [WORLD_HALF_SIZE - 1, 0],
        ].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.6, z]} castShadow>
            <boxGeometry args={[i < 2 ? WORLD_SIZE : 0.8, 1.2, i < 2 ? 0.8 : WORLD_SIZE]} />
            <meshStandardMaterial color="#5c4033" roughness={0.9} />
          </mesh>
        ))}
      </group>

      {/* Tron ground visual */}
      <group visible={!isNature}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} material={tronMaterial} receiveShadow>
          <planeGeometry args={[WORLD_SIZE + 60, WORLD_SIZE + 60]} />
        </mesh>
        {/* Center spawn ring */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[3.2, 3.6, 48]} />
          <meshBasicMaterial color="#00f5ff" transparent opacity={0.8} />
        </mesh>
        {/* Glowing perimeter rails */}
        {[
          [0, -WORLD_HALF_SIZE + 0.5],
          [0, WORLD_HALF_SIZE - 0.5],
          [-WORLD_HALF_SIZE + 0.5, 0],
          [WORLD_HALF_SIZE - 0.5, 0],
        ].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.6, z]}>
            <boxGeometry args={[i < 2 ? WORLD_SIZE : 0.35, 1.2, i < 2 ? 0.35 : WORLD_SIZE]} />
            <meshStandardMaterial
              color="#0b1830"
              emissive={i < 2 ? '#00f5ff' : '#ff6b1a'}
              emissiveIntensity={1.6}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
