'use client';

import { Canvas, useFrame } from '@react-three/fiber';
import { Stars, Environment, Lightformer, ContactShadows } from '@react-three/drei';
import { Suspense, useRef, useState, useEffect, useMemo } from 'react';
import { EffectComposer, Bloom, Noise } from '@react-three/postprocessing';
import * as THREE from 'three';
import { deterministicRange } from '@/lib/deterministic';
import { useThemeStore } from '@/stores/useThemeStore';

import HeroScene from './HeroScene';
import SkillsScene from './SkillsScene';
import ProjectScene from './ProjectScene';

function ParticleField({ colorHex }: { colorHex: string }) {
  const pointsRef = useRef<THREE.Points>(null);

  const geometry = useMemo(() => {
    const count = 1000;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = deterministicRange(i * 4 + 1, -20, 20);
      positions[i * 3 + 1] = deterministicRange(i * 4 + 2, -10, 10);
      positions[i * 3 + 2] = deterministicRange(i * 4 + 3, -20, 20);

      const color = new THREE.Color();
      color.set(colorHex);
      color.offsetHSL(0, 0, deterministicRange(i * 4 + 4, -0.05, 0.05));

      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [colorHex]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((state) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y = state.clock.elapsedTime * 0.02;
      pointsRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.1) * 0.5;
    }
  });

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        size={0.05}
        vertexColors
        transparent
        opacity={0.4}
        sizeAttenuation={true}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export default function GlobalBackground() {
  const [activeScene, setActiveScene] = useState<'hero' | 'skills' | 'projects' | 'none'>('hero');
  const theme = useThemeStore((state) => state.theme);
  const isNature = theme === 'nature';
  const primaryLight = isNature ? '#fbbf24' : '#00f5ff';
  const secondaryLight = isNature ? '#6ee7b7' : '#bc13fe';
  const accentLight = isNature ? '#d97706' : '#ff4da6';
  const particleColor = isNature ? '#bef264' : '#00f5ff';

  useEffect(() => {
    const sections: Array<{ id: string; scene: 'hero' | 'skills' | 'projects' }> = [
      { id: 'hero', scene: 'hero' },
      { id: 'skills', scene: 'skills' },
      { id: 'projects', scene: 'projects' },
    ];

    const ratios = new Map<string, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          ratios.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
        }

        let bestScene: 'hero' | 'skills' | 'projects' | 'none' = 'none';
        let bestRatio = 0.05;

        for (const { id, scene } of sections) {
          const ratio = ratios.get(id) ?? 0;
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestScene = scene;
          }
        }

        setActiveScene(bestScene);
      },
      { threshold: [0, 0.1, 0.25, 0.5, 0.75] }
    );

    for (const { id } of sections) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <div className="fixed inset-0 -z-50 pointer-events-none">
      <Canvas
        camera={{ position: [0, 0, 10], fov: 75 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        className="w-full h-full"
      >
        <Suspense fallback={null}>
          <ambientLight intensity={isNature ? 0.25 : 0.1} />
          <pointLight position={[0, 10, 0]} intensity={0.6} color={primaryLight} />

          {/* Procedural environment avoids external HDRI CDN requests */}
          <Environment resolution={256} frames={1}>
            <Lightformer intensity={2} position={[0, 5, 5]} scale={[10, 4, 1]} color={primaryLight} />
            <Lightformer intensity={1.5} position={[-6, 2, -4]} scale={[8, 4, 1]} color={secondaryLight} />
            <Lightformer intensity={1} position={[6, -3, 2]} scale={[6, 6, 1]} color={accentLight} />
          </Environment>
          <Stars radius={100} depth={50} count={2500} factor={4} saturation={0} fade speed={1} />
          <ContactShadows position={[0, -4, 0]} opacity={0.35} scale={20} blur={2} far={4.5} />

          <ParticleField colorHex={particleColor} />

          {activeScene === 'hero' && <HeroScene />}
          {activeScene === 'skills' && <SkillsScene />}
          {activeScene === 'projects' && <ProjectScene />}

          <EffectComposer>
            <Bloom intensity={0.5} luminanceThreshold={0.1} mipmapBlur />
            <Noise opacity={0.03} />
          </EffectComposer>
        </Suspense>
      </Canvas>
    </div>
  );
}
