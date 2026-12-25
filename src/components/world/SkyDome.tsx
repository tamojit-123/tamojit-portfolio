'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { deterministicRange } from '@/lib/deterministic';

const SKY_VERTEX = /* glsl */ `
  varying vec3 vWorldPosition;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const NATURE_SKY_FRAGMENT = /* glsl */ `
  varying vec3 vWorldPosition;
  void main() {
    float h = normalize(vWorldPosition).y;
    vec3 horizon = vec3(0.72, 0.85, 0.82);
    vec3 mid = vec3(0.32, 0.62, 0.78);
    vec3 zenith = vec3(0.14, 0.34, 0.56);
    vec3 col = mix(horizon, mid, smoothstep(-0.05, 0.25, h));
    col = mix(col, zenith, smoothstep(0.25, 0.85, h));
    gl_FragColor = vec4(col, 1.0);
  }
`;

const TRON_SKY_FRAGMENT = /* glsl */ `
  varying vec3 vWorldPosition;
  void main() {
    float h = normalize(vWorldPosition).y;
    vec3 horizon = vec3(0.03, 0.14, 0.24);
    vec3 orangeBand = vec3(0.28, 0.10, 0.04);
    vec3 zenith = vec3(0.015, 0.025, 0.07);
    vec3 col = mix(horizon, zenith, smoothstep(0.0, 0.55, h));
    float band = exp(-pow((h - 0.02) * 14.0, 2.0));
    col += orangeBand * band * 0.75;
    gl_FragColor = vec4(col, 1.0);
  }
`;

interface CloudSpec {
  x: number;
  y: number;
  z: number;
  scale: number;
  speed: number;
}

interface SkylineSpec {
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  accent: string;
}

export default function SkyDome({ isNature }: { isNature: boolean }) {
  const cloudsRef = useRef<THREE.Group>(null);

  const natureMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SKY_VERTEX,
        fragmentShader: NATURE_SKY_FRAGMENT,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    []
  );

  const tronMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SKY_VERTEX,
        fragmentShader: TRON_SKY_FRAGMENT,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    []
  );

  const clouds = useMemo<CloudSpec[]>(() => {
    return Array.from({ length: 18 }, (_, i) => ({
      x: deterministicRange(i * 4 + 1, -180, 180),
      y: deterministicRange(i * 4 + 2, 52, 86),
      z: deterministicRange(i * 4 + 3, -180, 180),
      scale: deterministicRange(i * 4 + 4, 3.5, 8.5),
      speed: deterministicRange(i * 4 + 5, 0.8, 2.0),
    }));
  }, []);

  const skyline = useMemo<SkylineSpec[]>(() => {
    return Array.from({ length: 42 }, (_, i) => {
      const angle = (i / 42) * Math.PI * 2;
      const dist = deterministicRange(i * 5 + 100, 210, 255);
      return {
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        w: deterministicRange(i * 5 + 101, 14, 34),
        h: deterministicRange(i * 5 + 102, 36, 130),
        d: deterministicRange(i * 5 + 103, 14, 34),
        accent: i % 3 === 0 ? '#ff6b1a' : '#00f5ff',
      };
    });
  }, []);

  useEffect(() => {
    return () => {
      natureMat.dispose();
      tronMat.dispose();
    };
  }, [natureMat, tronMat]);

  useFrame((state, delta) => {
    if (!isNature || !cloudsRef.current) return;
    const dt = Math.min(delta, 0.05);
    cloudsRef.current.children.forEach((child, i) => {
      const cloud = clouds[i];
      if (!cloud) return;
      child.position.x += cloud.speed * dt;
      if (child.position.x > 210) child.position.x = -210;
    });
    void state;
  });

  return (
    <group>
      {/* Gradient sky sphere */}
      <mesh material={isNature ? natureMat : tronMat}>
        <sphereGeometry args={[480, 24, 16]} />
      </mesh>

      {/* Nature sun & drifting stylized clouds */}
      <group visible={isNature}>
        <mesh position={[120, 140, -180]}>
          <sphereGeometry args={[20, 20, 20]} />
          <meshBasicMaterial color="#fff7d6" />
        </mesh>
        <group ref={cloudsRef}>
          {clouds.map((c, i) => (
            <group key={i} position={[c.x, c.y, c.z]} scale={c.scale}>
              <mesh position={[0, 0, 0]}>
                <dodecahedronGeometry args={[1.6, 0]} />
                <meshStandardMaterial color="#f8fafc" roughness={1} />
              </mesh>
              <mesh position={[1.3, -0.25, 0.2]}>
                <dodecahedronGeometry args={[1.15, 0]} />
                <meshStandardMaterial color="#eef6f4" roughness={1} />
              </mesh>
              <mesh position={[-1.25, -0.3, -0.15]}>
                <dodecahedronGeometry args={[1.05, 0]} />
                <meshStandardMaterial color="#eef6f4" roughness={1} />
              </mesh>
            </group>
          ))}
        </group>
      </group>

      {/* Distant Tron megastructure skyline ring */}
      <group visible={!isNature}>
        {skyline.map((b, i) => (
          <group key={i} position={[b.x, b.h / 2 - 4, b.z]}>
            <mesh>
              <boxGeometry args={[b.w, b.h, b.d]} />
              <meshBasicMaterial color="#040918" />
            </mesh>
            <mesh position={[0, b.h / 2 + 0.5, 0]}>
              <boxGeometry args={[b.w * 1.02, 1.1, b.d * 1.02]} />
              <meshBasicMaterial color={b.accent} transparent opacity={0.8} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
