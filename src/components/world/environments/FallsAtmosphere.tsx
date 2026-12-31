'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { deterministicRange } from '@/lib/deterministic';
import { useWorldStore } from '@/stores/useWorldStore';
import { getTerrainHeight } from '../terrainHeight';
import { LAKE_CENTER, WATERFALL_POS } from '../worldObstacles';

const MIST_VERT = /* glsl */ `
  attribute vec4 aSeed; // x: phase, y: speed, z: spread, w: scale
  uniform float uTime;
  varying vec2 vUv;
  varying float vAlpha;

  void main() {
    vUv = uv;
    float cycle = fract(uTime * aSeed.y + aSeed.x);
    float rise = cycle * 4.4;
    float radius = (0.4 + cycle * 1.45) * aSeed.z;
    float angle = aSeed.x * 6.2831853 + uTime * 0.28 + cycle * 1.2;

    vec3 offset = vec3(
      cos(angle) * radius,
      rise,
      sin(angle) * radius * 0.72 + cycle * 1.15
    );

    float size = aSeed.w * (0.65 + cycle * 1.35);
    vec3 billboard = position * size;
    // Camera-facing billboard offset using view matrix axes
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 worldPos = offset + right * billboard.x + up * billboard.y;

    vAlpha = sin(cycle * 3.1415926) * 0.42;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(worldPos, 1.0);
  }
`;

const MIST_FRAG = /* glsl */ `
  varying vec2 vUv;
  varying float vAlpha;

  void main() {
    vec2 centered = vUv - 0.5;
    float dist = length(centered) * 2.0;
    float puff = smoothstep(1.0, 0.15, dist);
    if (puff * vAlpha < 0.01) discard;
    gl_FragColor = vec4(0.88, 0.96, 1.0, puff * vAlpha);
  }
`;

const SHAFT_VERT = /* glsl */ `
  varying vec2 vUv;
  varying float vViewDot;

  void main() {
    vUv = uv;
    vec3 worldNormal = normalize(mat3(modelMatrix) * normal);
    vec3 worldPos = (modelMatrix * vec4(position, 1.0)).xyz;
    vec3 viewDir = normalize(cameraPosition - worldPos);
    vViewDot = abs(dot(worldNormal, viewDir));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SHAFT_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec2 vUv;
  varying float vViewDot;

  void main() {
    float vertical = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
    float band = 0.72 + 0.28 * sin(vUv.x * 18.8495 + uTime * 0.35 + vUv.y * 4.0);
    float edgeSoft = pow(vViewDot, 1.4);
    float alpha = vertical * band * edgeSoft * uOpacity;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

const SHAFT_CONFIGS: Array<{
  pos: [number, number, number];
  rot: [number, number, number];
  height: number;
  bottomR: number;
}> = [
  { pos: [33.5, 9.5, 6.2], rot: [0.18, 0.1, 0.42], height: 22, bottomR: 5.2 },
  { pos: [39.5, 8.8, 7.6], rot: [0.22, -0.08, 0.38], height: 20, bottomR: 4.8 },
  { pos: [45.2, 9.2, 5.2], rot: [0.16, 0.15, 0.44], height: 21, bottomR: 5.0 },
];

/**
 * Effects #9 (instanced vertex-animated mist & spray) and #10 (volumetric
 * additive noise light shafts) for the Falls Deck hero scene.
 */
export default function FallsAtmosphere({ visible }: { visible: boolean }) {
  const quality = useWorldStore((state) => state.quality);
  const dayPhase = useWorldStore((state) => state.dayPhase);
  const mistMeshRef = useRef<THREE.Mesh>(null);
  const shaftGroupRef = useRef<THREE.Group>(null);

  const particleCount = quality === 'high' ? 90 : quality === 'medium' ? 56 : 24;
  const showShafts = quality !== 'low';

  const lakeY = useMemo(
    () => Math.max(-1.0, getTerrainHeight(LAKE_CENTER.x, LAKE_CENTER.z) + 0.35),
    []
  );

  const mistGeo = useMemo(() => {
    const base = new THREE.PlaneGeometry(1, 1);
    const inst = new THREE.InstancedBufferGeometry();
    inst.index = base.index;
    inst.attributes.position = base.attributes.position;
    inst.attributes.uv = base.attributes.uv;
    inst.instanceCount = particleCount;

    const seeds = new Float32Array(particleCount * 4);
    for (let i = 0; i < particleCount; i++) {
      seeds[i * 4] = deterministicRange(i * 5 + 1, 0, 1); // phase
      seeds[i * 4 + 1] = deterministicRange(i * 5 + 2, 0.14, 0.28); // speed
      seeds[i * 4 + 2] = deterministicRange(i * 5 + 3, 1.0, 2.8); // spread
      seeds[i * 4 + 3] = deterministicRange(i * 5 + 4, 1.2, 2.4); // scale
    }
    inst.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
    base.dispose();
    return inst;
  }, [particleCount]);

  const mistMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: MIST_VERT,
        fragmentShader: MIST_FRAG,
        uniforms: { uTime: { value: 0 } },
        transparent: true,
        depthWrite: false,
      }),
    []
  );

  const shaftMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SHAFT_VERT,
        fragmentShader: SHAFT_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0.12 },
          uColor: { value: new THREE.Color('#ffe2a8') },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    []
  );

  useEffect(() => {
    return () => {
      mistGeo.dispose();
      mistMat.dispose();
      shaftMat.dispose();
    };
  }, [mistGeo, mistMat, shaftMat]);

  useFrame((state) => {
    if (!visible) return;
    const t = state.clock.elapsedTime;
    const mMat = mistMeshRef.current?.material;
    if (mMat instanceof THREE.ShaderMaterial) {
      mMat.uniforms.uTime.value = t;
    }
    const firstShaft = shaftGroupRef.current?.children[0] as THREE.Mesh | undefined;
    const sMat = firstShaft?.material;
    if (sMat instanceof THREE.ShaderMaterial) {
      sMat.uniforms.uTime.value = t;
      const opacity = sMat.uniforms.uOpacity as { value: number };
      const color = sMat.uniforms.uColor as { value: THREE.Color };
      if (dayPhase === 'night') {
        opacity.value = 0.035;
        color.value.set('#93c5fd');
      } else if (dayPhase === 'dusk') {
        opacity.value = 0.16;
        color.value.set('#fdba74');
      } else {
        opacity.value = 0.12;
        color.value.set('#ffe2a8');
      }
    }
  });

  if (!visible) return null;

  return (
    <group name="falls-atmosphere">
      {/* Effect #9: Instanced vertex-animated mist & spray at waterfall base */}
      <mesh
        ref={mistMeshRef}
        geometry={mistGeo}
        material={mistMat}
        position={[WATERFALL_POS.x, lakeY + 0.18, WATERFALL_POS.z + 1.4]}
        frustumCulled={false}
      />

      {/* Effect #10: Soft additive golden-hour light shafts (disabled on Low) */}
      {showShafts && (
        <group ref={shaftGroupRef}>
          {SHAFT_CONFIGS.map((s, idx) => (
            <mesh
              key={`shaft-${idx}`}
              position={[s.pos[0], lakeY + s.pos[1], s.pos[2]]}
              rotation={s.rot}
              material={shaftMat}
            >
              <coneGeometry args={[s.bottomR, s.height, 14, 1, true]} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}
