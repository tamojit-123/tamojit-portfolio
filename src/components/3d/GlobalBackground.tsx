'use client';

import { Canvas, useFrame } from '@react-three/fiber';
import { Stars, Environment } from '@react-three/drei';
import { Suspense, useRef, useState, useEffect, useMemo } from 'react';
import { EffectComposer, Bloom, Noise } from '@react-three/postprocessing';
import * as THREE from 'three';
import { deterministicRange } from '@/lib/deterministic';

import HeroScene from './HeroScene';
import SkillsScene from './SkillsScene';
import ProjectScene from './ProjectScene';

function ParticleField() {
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
      color.set('#00f5ff');
      color.offsetHSL(0, 0, deterministicRange(i * 4 + 4, -0.05, 0.05));

      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, []);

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

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      const windowHeight = window.innerHeight;

      // Use a simple weighted transition or intersection check
      // These thresholds are rough, but we can make the switch less abrupt
      if (scrollY < windowHeight * 0.8) {
        setActiveScene('hero');
      } else if (scrollY < windowHeight * 2.5) {
        setActiveScene('skills');
      } else if (scrollY < windowHeight * 4.0) {
        setActiveScene('projects');
      } else {
        setActiveScene('none');
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="fixed inset-0 -z-50 pointer-events-none">
      <Canvas
        camera={{ position: [0, 0, 10], fov: 75 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        className="w-full h-full"
      >
        <Suspense fallback={null}>
          <ambientLight intensity={0.1} />
          <pointLight position={[0, 10, 0]} intensity={0.5} color="#00f5ff" />

          <Environment preset="city" />
          <Stars radius={100} depth={50} count={2000} factor={4} saturation={0} fade speed={1} />

          <ParticleField />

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
