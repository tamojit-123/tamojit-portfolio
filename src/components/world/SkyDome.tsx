'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { deterministicRange } from '@/lib/deterministic';
import { useWorldStore } from '@/stores/useWorldStore';
import { worldLiveState } from './worldLiveState';
import { createDisplacedCliffGeometry } from './environments/proceduralCliff';

const SKY_VERTEX = /* glsl */ `
  varying vec3 vWorldPosition;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const NATURE_SKY_FRAGMENT = /* glsl */ `
  uniform float uNight;
  varying vec3 vWorldPosition;
  void main() {
    float h = normalize(vWorldPosition).y;
    vec3 dayHorizon = vec3(0.72, 0.85, 0.82);
    vec3 dayMid = vec3(0.32, 0.62, 0.78);
    vec3 dayZenith = vec3(0.14, 0.34, 0.56);

    vec3 duskHorizon = vec3(0.92, 0.52, 0.28);
    vec3 duskMid = vec3(0.42, 0.28, 0.48);
    vec3 duskZenith = vec3(0.10, 0.12, 0.28);

    vec3 nightHorizon = vec3(0.06, 0.11, 0.20);
    vec3 nightMid = vec3(0.03, 0.06, 0.13);
    vec3 nightZenith = vec3(0.01, 0.02, 0.06);

    vec3 horizon;
    vec3 mid;
    vec3 zenith;
    if (uNight < 0.5) {
      float k = uNight * 2.0;
      horizon = mix(dayHorizon, duskHorizon, k);
      mid = mix(dayMid, duskMid, k);
      zenith = mix(dayZenith, duskZenith, k);
    } else {
      float k = (uNight - 0.5) * 2.0;
      horizon = mix(duskHorizon, nightHorizon, k);
      mid = mix(duskMid, nightMid, k);
      zenith = mix(duskZenith, nightZenith, k);
    }

    vec3 col = mix(horizon, mid, smoothstep(-0.05, 0.25, h));
    col = mix(col, zenith, smoothstep(0.25, 0.85, h));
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

export default function SkyDome() {
  const cloudsRef = useRef<THREE.Group>(null);
  const sunRef = useRef<THREE.Mesh>(null);
  const moonRef = useRef<THREE.Mesh>(null);
  const natureMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const dayPhase = useWorldStore((state) => state.dayPhase);

  const natureMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uNight: { value: 0 } },
        vertexShader: SKY_VERTEX,
        fragmentShader: NATURE_SKY_FRAGMENT,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    []
  );

  const mountainGeos = useMemo(() => {
    const createPeak = (seed: number, snow: boolean) => {
      const geo = createDisplacedCliffGeometry(1, 3, {
        seed,
        amp: 0.34,
        crackAmp: 0.18,
        freq: 1.8,
        squashX: 1.0,
        squashY: 1.12,
        squashZ: 1.0,
        flattenTop: false,
        mossStrength: 0.45,
      });
      if (snow) {
        const pos = geo.attributes.position as THREE.BufferAttribute;
        const col = geo.attributes.color as THREE.BufferAttribute;
        const snowColor = new THREE.Color('#eef2f6');
        const temp = new THREE.Color();
        for (let i = 0; i < pos.count; i++) {
          const y = pos.getY(i);
          if (y > 0.32) {
            const t = Math.min(1, (y - 0.32) / 0.55);
            temp.setRGB(col.getX(i), col.getY(i), col.getZ(i)).lerp(snowColor, t * 0.92);
            col.setXYZ(i, temp.r, temp.g, temp.b);
          }
        }
        col.needsUpdate = true;
      }
      return geo;
    };

    return [
      createPeak(201, false),
      createPeak(307, false),
      createPeak(419, true),
      createPeak(523, true),
    ];
  }, []);

  useEffect(() => {
    return () => {
      mountainGeos.forEach((g) => g.dispose());
    };
  }, [mountainGeos]);

  const clouds = useMemo<CloudSpec[]>(() => {
    return Array.from({ length: 18 }, (_, i) => ({
      x: deterministicRange(i * 4 + 1, -180, 180),
      y: deterministicRange(i * 4 + 2, 52, 86),
      z: deterministicRange(i * 4 + 3, -180, 180),
      scale: deterministicRange(i * 4 + 4, 3.5, 8.5),
      speed: deterministicRange(i * 4 + 5, 0.8, 2.0),
    }));
  }, []);

  const mountains = useMemo(() => {
    return Array.from({ length: 28 }, (_, i) => {
      const angle = (i / 28) * Math.PI * 2;
      const dist = deterministicRange(i * 4 + 300, 175, 220);
      const height = deterministicRange(i * 4 + 301, 38, 92);
      const radius = deterministicRange(i * 4 + 302, 26, 48);
      return {
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        height,
        radius,
        rotY: deterministicRange(i * 4 + 303, 0, Math.PI * 2),
        snowCap: height > 60,
      };
    });
  }, []);

  useEffect(() => {
    natureMatRef.current = natureMat;
    return () => {
      natureMatRef.current = null;
      natureMat.dispose();
    };
  }, [natureMat]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);

    const targetNight =
      dayPhase === 'day'
        ? 0
        : dayPhase === 'dusk'
          ? 0.52
          : dayPhase === 'night'
            ? 1
            : 0.5 - 0.5 * Math.cos(state.clock.elapsedTime * 0.045);

    worldLiveState.dayNightFactor += (targetNight - worldLiveState.dayNightFactor) * Math.min(1, dt * 1.8);
    const night = worldLiveState.dayNightFactor;

    if (natureMatRef.current) {
      natureMatRef.current.uniforms.uNight.value = night;
    }

    if (sunRef.current) {
      const elev = (1 - night) * 150 - 30;
      sunRef.current.position.set(120, elev, -180);
      sunRef.current.visible = night < 0.85;
    }
    if (moonRef.current) {
      const elev = night * 135 - 25;
      moonRef.current.position.set(-115, elev, -165);
      moonRef.current.visible = night > 0.35;
    }

    if (cloudsRef.current) {
      cloudsRef.current.children.forEach((child, i) => {
        const cloud = clouds[i];
        if (!cloud) return;
        child.position.x += cloud.speed * dt;
        if (child.position.x > 210) child.position.x = -210;
      });
    }
  });

  return (
    <group>
      <mesh material={natureMat}>
        <sphereGeometry args={[480, 24, 16]} />
      </mesh>

      {/* Displaced low-poly mountain range surrounding the valley */}
      {mountains.map((m, i) => {
        const geo = m.snowCap ? mountainGeos[2 + (i % 2)] : mountainGeos[i % 2];
        return (
          <mesh
            key={`mtn-${i}`}
            geometry={geo}
            position={[m.x, -4 + m.height * 0.34, m.z]}
            rotation={[0, m.rotY, 0]}
            scale={[m.radius * 0.95, m.height * 0.72, m.radius * 0.9]}
          >
            <meshStandardMaterial vertexColors roughness={0.95} metalness={0.02} />
          </mesh>
        );
      })}

      <mesh ref={sunRef} position={[120, 140, -180]}>
        <sphereGeometry args={[20, 20, 20]} />
        <meshBasicMaterial color="#fff7d6" />
      </mesh>
      <mesh ref={moonRef} position={[-115, 80, -165]} visible={false}>
        <sphereGeometry args={[12, 20, 20]} />
        <meshBasicMaterial color="#e2e8f0" />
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
  );
}
