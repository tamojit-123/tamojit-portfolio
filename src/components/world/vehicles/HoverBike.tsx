'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import { HOVER_BIKE_METRICS } from './vehicleMetrics';

interface HoverBikeProps {
  speedRef: React.MutableRefObject<number>;
  steerRef: React.MutableRefObject<number>;
}

export default function HoverBike({ speedRef, steerRef }: HoverBikeProps) {
  const leanRef = useRef<THREE.Group>(null);
  const trailRef = useRef<THREE.Group>(null);

  // Iconic curved Tron: Legacy Light-Cycle side silhouette (ExtrudeGeometry)
  const { shellGeo, canopyGeo, spineTrimGeo } = useMemo(() => {
    // Main sculpted fairing wrapping tightly over front & rear hubless wheels
    const shell = new THREE.Shape();
    shell.moveTo(-1.82, 0.42);
    shell.quadraticCurveTo(-1.72, 1.04, -1.08, 1.08); // Front wheel arch shroud
    shell.quadraticCurveTo(-0.55, 1.12, -0.22, 0.92); // Low cockpit dip
    shell.quadraticCurveTo(0.28, 0.72, 0.78, 1.08); // Rise over rear fender
    shell.quadraticCurveTo(1.52, 1.16, 1.84, 0.56); // Rear wheel arch shroud
    shell.lineTo(1.74, 0.34);
    shell.lineTo(0.68, 0.36);
    shell.quadraticCurveTo(0.0, 0.28, -0.78, 0.34);
    shell.lineTo(-1.72, 0.32);
    shell.closePath();

    const extrudedShell = new THREE.ExtrudeGeometry(shell, {
      depth: 0.58,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.06,
      bevelSegments: 5,
    });
    extrudedShell.translate(0, 0, -0.29);
    extrudedShell.rotateY(-Math.PI / 2); // -Z is forward
    extrudedShell.computeVertexNormals();

    // Swept low-slung tinted glass canopy along the nose cowl
    const canopy = new THREE.Shape();
    canopy.moveTo(-1.42, 0.96);
    canopy.quadraticCurveTo(-0.88, 1.38, -0.18, 1.24);
    canopy.lineTo(0.32, 1.02);
    canopy.lineTo(-0.32, 0.92);
    canopy.lineTo(-1.26, 0.9);
    canopy.closePath();

    const extrudedCanopy = new THREE.ExtrudeGeometry(canopy, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.04,
      bevelSegments: 4,
    });
    extrudedCanopy.translate(0, 0, -0.21);
    extrudedCanopy.rotateY(-Math.PI / 2);
    extrudedCanopy.computeVertexNormals();

    // Continuous sweeping neon trim curve along the side cowling
    const trimCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.46, -1.78),
      new THREE.Vector3(0, 0.98, -1.32),
      new THREE.Vector3(0, 1.04, -0.68),
      new THREE.Vector3(0, 0.86, 0.0),
      new THREE.Vector3(0, 1.04, 0.82),
      new THREE.Vector3(0, 0.92, 1.48),
      new THREE.Vector3(0, 0.48, 1.82),
    ]);
    const tube = new THREE.TubeGeometry(trimCurve, 32, 0.032, 8, false);

    return { shellGeo: extrudedShell, canopyGeo: extrudedCanopy, spineTrimGeo: tube };
  }, []);

  useEffect(() => {
    return () => {
      shellGeo.dispose();
      canopyGeo.dispose();
      spineTrimGeo.dispose();
    };
  }, [shellGeo, canopyGeo, spineTrimGeo]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (leanRef.current) {
      // Dynamic leaning into turns for iconic light-cycle agility
      const targetLean = -steerRef.current * Math.min(0.46, Math.abs(speedRef.current) * 0.022 + 0.08);
      leanRef.current.rotation.z += (targetLean - leanRef.current.rotation.z) * Math.min(1, dt * 10);
    }
    if (trailRef.current) {
      const length = Math.max(0.8, Math.min(7.5, Math.abs(speedRef.current) * 0.28 + 0.8));
      trailRef.current.scale.z = length;
      trailRef.current.position.z = 1.9 + length * 0.5;
    }
  });

  return (
    <group>
      {/* Ground-locked glowing cyan under-shadow above Tron spawn ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, HOVER_BIKE_METRICS.shadowY, 0]}>
        <circleGeometry args={[1.95, 32]} />
        <meshBasicMaterial color="#00f5ff" transparent opacity={0.22} depthWrite={false} />
      </mesh>

      {/* Apply exact model-origin + riding hover clearance offset */}
      <group ref={leanRef} position={[0, HOVER_BIKE_METRICS.visualOffsetY, 0]}>
        {/* Main sculpted curved fairing body */}
        <mesh geometry={shellGeo} castShadow receiveShadow>
          <meshStandardMaterial color="#070c18" roughness={0.14} metalness={0.94} />
        </mesh>

        {/* Sleek tinted glass canopy */}
        <mesh geometry={canopyGeo}>
          <meshStandardMaterial
            color="#031d30"
            emissive="#00f5ff"
            emissiveIntensity={0.38}
            roughness={0.06}
            metalness={0.96}
          />
        </mesh>

        {/* Left & right continuous sweeping neon side trim rails */}
        <mesh geometry={spineTrimGeo} position={[-0.41, 0, 0]}>
          <meshStandardMaterial
            color="#00f5ff"
            emissive="#00f5ff"
            emissiveIntensity={2.6}
            toneMapped={false}
          />
        </mesh>
        <mesh geometry={spineTrimGeo} position={[0.41, 0, 0]}>
          <meshStandardMaterial
            color="#00f5ff"
            emissive="#00f5ff"
            emissiveIntensity={2.6}
            toneMapped={false}
          />
        </mesh>

        {/* Oversized hubless FRONT wheel (-Z forward) with dual glowing neon rings */}
        <group position={[0, 0.5, -1.32]}>
          {/* Thick matte obsidian tire shroud */}
          <mesh rotation={[0, Math.PI / 2, 0]} castShadow>
            <torusGeometry args={[0.42, 0.16, 16, 36]} />
            <meshStandardMaterial color="#050811" roughness={0.3} metalness={0.85} />
          </mesh>
          {/* Left & right cyan glowing hubless halo rims */}
          {[-0.145, 0.145].map((wx) => (
            <mesh key={wx} position={[wx, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.37, 0.032, 10, 32]} />
              <meshStandardMaterial
                color="#00f5ff"
                emissive="#00f5ff"
                emissiveIntensity={2.8}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>

        {/* Oversized hubless REAR wheel (+Z rear) with dual glowing neon rings */}
        <group position={[0, 0.54, 1.32]}>
          <mesh rotation={[0, Math.PI / 2, 0]} castShadow>
            <torusGeometry args={[0.46, 0.2, 16, 36]} />
            <meshStandardMaterial color="#050811" roughness={0.3} metalness={0.85} />
          </mesh>
          {/* Left & right cyan-orange dual glowing halo rims */}
          {[-0.18, 0.18].map((wx) => (
            <mesh key={wx} position={[wx, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.4, 0.036, 10, 32]} />
              <meshStandardMaterial
                color="#ff6b1a"
                emissive="#ff6b1a"
                emissiveIntensity={2.6}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>

        {/* Sculpted prone rider tucked cleanly inside the light-cycle cockpit */}
        <group position={[0, 1.06, 0.18]}>
          {/* Curved torso armor */}
          <mesh position={[0, 0.16, 0.06]} rotation={[0.92, 0, 0]} castShadow>
            <capsuleGeometry args={[0.2, 0.54, 8, 16]} />
            <meshStandardMaterial color="#080e1c" roughness={0.2} metalness={0.9} />
          </mesh>
          {/* Glowing Identity Disc ring mounted on rider's back */}
          <mesh position={[0, 0.34, 0.22]} rotation={[0.68, 0, 0]}>
            <torusGeometry args={[0.14, 0.022, 8, 24]} />
            <meshStandardMaterial
              color="#00f5ff"
              emissive="#00f5ff"
              emissiveIntensity={2.6}
              toneMapped={false}
            />
          </mesh>
          {/* Sleek aero helmet */}
          <mesh position={[0, 0.36, -0.34]} rotation={[0.25, 0, 0]} castShadow>
            <sphereGeometry args={[0.19, 16, 16]} />
            <meshStandardMaterial color="#060b16" roughness={0.1} metalness={0.96} />
          </mesh>
          {/* Glowing curved visor */}
          <mesh position={[0, 0.35, -0.5]} rotation={[0.2, 0, 0]}>
            <boxGeometry args={[0.24, 0.075, 0.06]} />
            <meshStandardMaterial
              color="#00f5ff"
              emissive="#00f5ff"
              emissiveIntensity={2.6}
              toneMapped={false}
            />
          </mesh>
          {/* Rider arms reaching to handlebars */}
          {[-0.22, 0.22].map((ax) => (
            <mesh key={ax} position={[ax, 0.14, -0.32]} rotation={[1.2, 0, ax > 0 ? 0.18 : -0.18]}>
              <capsuleGeometry args={[0.065, 0.42, 6, 10]} />
              <meshStandardMaterial color="#080e1c" roughness={0.25} metalness={0.88} />
            </mesh>
          ))}
        </group>

        {/* Front dual laser headlight bar */}
        <mesh position={[0, 0.62, -1.84]}>
          <boxGeometry args={[0.42, 0.065, 0.08]} />
          <meshStandardMaterial
            color="#e0faff"
            emissive="#00f5ff"
            emissiveIntensity={3.0}
            toneMapped={false}
          />
        </mesh>

        {/* Rear orange emitter housing */}
        <mesh position={[0, 0.56, 1.88]}>
          <boxGeometry args={[0.36, 0.28, 0.12]} />
          <meshStandardMaterial
            color="#ff6b1a"
            emissive="#ff6b1a"
            emissiveIntensity={2.4}
            toneMapped={false}
          />
        </mesh>

        {/* Dynamic velocity-scaled Tron Light-Wall Ribbon trail */}
        <group ref={trailRef} position={[0, 0.5, 2.4]}>
          {/* Translucent energy wall core */}
          <mesh>
            <boxGeometry args={[0.05, 0.86, 1]} />
            <meshBasicMaterial color="#00f5ff" transparent opacity={0.34} depthWrite={false} />
          </mesh>
          {/* Bright top & bottom laser edge rails */}
          <mesh position={[0, 0.44, 0]}>
            <boxGeometry args={[0.07, 0.05, 1]} />
            <meshBasicMaterial color="#a5f3fc" transparent opacity={0.9} depthWrite={false} />
          </mesh>
          <mesh position={[0, -0.42, 0]}>
            <boxGeometry args={[0.07, 0.05, 1]} />
            <meshBasicMaterial color="#ff6b1a" transparent opacity={0.85} depthWrite={false} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
