'use client';

import { Canvas } from '@react-three/fiber';
import { OrbitControls, Sphere, MeshDistortMaterial, Float, Stars } from '@react-three/drei';
import { Suspense } from 'react';
import { deterministicRange, deterministicUnit } from '@/lib/deterministic';

const PARTICLE_COLORS = ['#00f5ff', '#bc13fe', '#ff006e'] as const;

function AnimatedSphere() {
  return (
    <Float speed={2} rotationIntensity={1.5} floatIntensity={2}>
      <Sphere args={[1, 100, 200]} scale={2.2}>
        <MeshDistortMaterial
          color="#00f5ff"
          attach="material"
          distort={0.4}
          speed={2}
          roughness={0.2}
          metalness={0.8}
        />
      </Sphere>
    </Float>
  );
}

function FloatingRings() {
  return (
    <group>
      <Float speed={1.5} rotationIntensity={2} floatIntensity={1}>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <torusGeometry args={[3, 0.02, 16, 100]} />
          <meshStandardMaterial color="#bc13fe" emissive="#bc13fe" emissiveIntensity={2} />
        </mesh>
      </Float>
      <Float speed={1} rotationIntensity={3} floatIntensity={1.5}>
        <mesh rotation={[Math.PI / 2.5, 0, 0]} position={[0, 0, 0]}>
          <torusGeometry args={[3.5, 0.02, 16, 100]} />
          <meshStandardMaterial color="#ff006e" emissive="#ff006e" emissiveIntensity={2} />
        </mesh>
      </Float>
      <Float speed={2} rotationIntensity={1} floatIntensity={2}>
        <mesh rotation={[Math.PI / 3, 0, 0]} position={[0, 0, 0]}>
          <torusGeometry args={[2.5, 0.02, 16, 100]} />
          <meshStandardMaterial color="#0066ff" emissive="#0066ff" emissiveIntensity={2} />
        </mesh>
      </Float>
    </group>
  );
}

function FloatingParticles() {
  const particles = Array.from({ length: 200 }, (_, index) => ({
    position: [
      deterministicRange(index * 10 + 1, -7.5, 7.5),
      deterministicRange(index * 10 + 2, -7.5, 7.5),
      deterministicRange(index * 10 + 3, -7.5, 7.5),
    ] as [number, number, number],
    scale: deterministicRange(index * 10 + 4, 0.01, 0.03),
    color: PARTICLE_COLORS[Math.floor(deterministicUnit(index * 10 + 5) * PARTICLE_COLORS.length)],
    speed: deterministicRange(index * 10 + 6, 1, 3),
  }));

  return (
    <group>
      {particles.map((particle, i) => (
        <Float key={i} speed={particle.speed} rotationIntensity={1} floatIntensity={1}>
          <mesh position={particle.position} scale={particle.scale}>
            <octahedronGeometry />
            <meshStandardMaterial
              color={particle.color}
              emissive={particle.color}
              emissiveIntensity={2}
            />
          </mesh>
        </Float>
      ))}
    </group>
  );
}

function GeometricShapes() {
  return (
    <group>
      <Float speed={1.5} rotationIntensity={2} floatIntensity={1.5} position={[4, 2, -3]}>
        <mesh>
          <icosahedronGeometry args={[0.5, 0]} />
          <meshStandardMaterial color="#00f5ff" emissive="#00f5ff" emissiveIntensity={2} wireframe />
        </mesh>
      </Float>
      <Float speed={2} rotationIntensity={3} floatIntensity={2} position={[-4, -2, -2]}>
        <mesh>
          <octahedronGeometry args={[0.4, 0]} />
          <meshStandardMaterial color="#bc13fe" emissive="#bc13fe" emissiveIntensity={2} wireframe />
        </mesh>
      </Float>
      <Float speed={1} rotationIntensity={1} floatIntensity={1} position={[3, -3, -4]}>
        <mesh>
          <tetrahedronGeometry args={[0.5, 0]} />
          <meshStandardMaterial color="#ff006e" emissive="#ff006e" emissiveIntensity={2} wireframe />
        </mesh>
      </Float>
      <Float speed={1.5} rotationIntensity={2} floatIntensity={1.5} position={[-3, 3, -3]}>
        <mesh>
          <dodecahedronGeometry args={[0.4, 0]} />
          <meshStandardMaterial color="#0066ff" emissive="#0066ff" emissiveIntensity={2} wireframe />
        </mesh>
      </Float>
    </group>
  );
}

export default function HeroScene() {
  return (
    <div className="absolute inset-0 -z-10">
      <Canvas
        camera={{ position: [0, 0, 8], fov: 75 }}
        gl={{ antialias: true, alpha: true }}
        className="w-full h-full"
      >
        <Suspense fallback={null}>
          {/* Lighting */}
          <ambientLight intensity={0.2} />
          <pointLight position={[10, 10, 10]} intensity={1} color="#00f5ff" />
          <pointLight position={[-10, -10, -10]} intensity={1} color="#bc13fe" />
          <pointLight position={[0, 0, 10]} intensity={0.5} color="#ff006e" />

          {/* Background Stars */}
          <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />

          {/* Main 3D Elements */}
          <AnimatedSphere />
          <FloatingRings />
          <FloatingParticles />
          <GeometricShapes />

          {/* Camera Controls */}
          <OrbitControls
            enableZoom={false}
            enablePan={false}
            autoRotate
            autoRotateSpeed={0.5}
            maxPolarAngle={Math.PI / 1.5}
            minPolarAngle={Math.PI / 3}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
