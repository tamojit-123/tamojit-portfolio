'use client';

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

interface TronCruiserProps {
  accent?: string;
  scale?: number;
  withTrail?: boolean;
}

/**
 * Sleek sculpted futuristic hypercar / light-spinner built from curved Bézier
 * ExtrudeGeometry with hubless neon wheels, swept canopy, rear fins & plasma trail.
 */
export default function TronCruiser({
  accent = '#00f5ff',
  scale = 1,
  withTrail = true,
}: TronCruiserProps) {
  const { bodyGeo, canopyGeo, wheelGeo, fenderGeo } = useMemo(() => {
    // Side silhouette profile (X = length along Z after rotateY, Y = height)
    const body = new THREE.Shape();
    body.moveTo(-2.15, 0.02); // Rear bumper bottom
    body.lineTo(2.05, 0.02); // Front splitter bottom
    body.quadraticCurveTo(2.22, 0.06, 2.18, 0.24); // Nose tip
    body.quadraticCurveTo(1.75, 0.44, 0.95, 0.48); // Swept low hood
    body.quadraticCurveTo(0.35, 0.56, -0.15, 0.72); // Windshield base -> roof peak
    body.quadraticCurveTo(-0.95, 0.76, -1.78, 0.56); // Fastback rear deck
    body.lineTo(-2.12, 0.42); // Rear spoiler lip
    body.quadraticCurveTo(-2.22, 0.22, -2.15, 0.02); // Rear diffuser curve

    const bGeo = new THREE.ExtrudeGeometry(body, {
      depth: 1.48,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.08,
      bevelThickness: 0.1,
    });
    bGeo.center();
    bGeo.rotateY(Math.PI / 2); // Align nose toward -Z

    // Tinted swept cockpit glass dome
    const canopy = new THREE.Shape();
    canopy.moveTo(-0.92, 0.0);
    canopy.lineTo(0.75, 0.0);
    canopy.quadraticCurveTo(0.32, 0.34, -0.25, 0.36);
    canopy.quadraticCurveTo(-0.72, 0.34, -0.92, 0.0);

    const cGeo = new THREE.ExtrudeGeometry(canopy, {
      depth: 1.18,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.04,
      bevelThickness: 0.04,
    });
    cGeo.center();
    cGeo.rotateY(Math.PI / 2);

    // Hubless glowing neon halo rim
    const wGeo = new THREE.TorusGeometry(0.34, 0.075, 10, 24);
    wGeo.rotateY(Math.PI / 2);

    // Curved dark wheel-arch shroud
    const fGeo = new THREE.TorusGeometry(0.42, 0.065, 8, 18, Math.PI);
    fGeo.rotateY(Math.PI / 2);

    return { bodyGeo: bGeo, canopyGeo: cGeo, wheelGeo: wGeo, fenderGeo: fGeo };
  }, []);

  useEffect(() => {
    return () => {
      bodyGeo.dispose();
      canopyGeo.dispose();
      wheelGeo.dispose();
      fenderGeo.dispose();
    };
  }, [bodyGeo, canopyGeo, wheelGeo, fenderGeo]);

  return (
    <group scale={scale}>
      {/* Sculpted glossy obsidian hypercar chassis */}
      <mesh geometry={bodyGeo} position={[0, 0.34, 0]} castShadow>
        <meshStandardMaterial color="#070e1c" metalness={0.94} roughness={0.14} />
      </mesh>

      {/* Panoramic tinted cockpit glass */}
      <mesh geometry={canopyGeo} position={[0, 0.66, 0.14]}>
        <meshStandardMaterial
          color="#0b1f38"
          emissive={accent}
          emissiveIntensity={0.45}
          metalness={0.9}
          roughness={0.08}
        />
      </mesh>

      {/* Side neon trim accent strips running nose to tail */}
      <mesh position={[-0.86, 0.34, 0]}>
        <boxGeometry args={[0.04, 0.07, 3.65]} />
        <meshBasicMaterial color={accent} toneMapped={false} />
      </mesh>
      <mesh position={[0.86, 0.34, 0]}>
        <boxGeometry args={[0.04, 0.07, 3.65]} />
        <meshBasicMaterial color={accent} toneMapped={false} />
      </mesh>

      {/* Front full-width futuristic laser lightbar */}
      <mesh position={[0, 0.25, -2.18]}>
        <boxGeometry args={[1.42, 0.075, 0.06]} />
        <meshBasicMaterial color="#e0f2fe" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.16, -2.15]}>
        <boxGeometry args={[1.56, 0.05, 0.08]} />
        <meshBasicMaterial color={accent} toneMapped={false} />
      </mesh>

      {/* Rear twin aerodynamic stabilizer fins */}
      <mesh position={[-0.64, 0.68, 1.72]} rotation={[-0.28, 0, 0.12]}>
        <boxGeometry args={[0.07, 0.42, 0.85]} />
        <meshStandardMaterial color="#0c1830" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0.64, 0.68, 1.72]} rotation={[-0.28, 0, -0.12]}>
        <boxGeometry args={[0.07, 0.42, 0.85]} />
        <meshStandardMaterial color="#0c1830" metalness={0.9} roughness={0.2} />
      </mesh>

      {/* Rear full-width taillight bar + dual plasma thruster cores */}
      <mesh position={[0, 0.42, 2.16]}>
        <boxGeometry args={[1.38, 0.08, 0.06]} />
        <meshBasicMaterial color={accent} toneMapped={false} />
      </mesh>
      <mesh position={[-0.36, 0.2, 2.14]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.14, 0.16, 0.12, 14]} />
        <meshBasicMaterial color={accent} toneMapped={false} />
      </mesh>
      <mesh position={[0.36, 0.2, 2.14]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.14, 0.16, 0.12, 14]} />
        <meshBasicMaterial color={accent} toneMapped={false} />
      </mesh>

      {/* Four hubless glowing neon wheels with wheel-arch shrouds */}
      {[
        [-0.84, 0.05, -1.32],
        [0.84, 0.05, -1.32],
        [-0.86, 0.06, 1.32],
        [0.86, 0.06, 1.32],
      ].map(([wx, wy, wz], idx) => (
        <group key={`wh-${idx}`} position={[wx, wy, wz]}>
          <mesh geometry={wheelGeo}>
            <meshBasicMaterial color={accent} toneMapped={false} />
          </mesh>
          <mesh geometry={fenderGeo} position={[0, 0.03, 0]}>
            <meshStandardMaterial color="#0b152a" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      ))}

      {/* Dual tapered neon light-ribbon trail */}
      {withTrail && (
        <>
          <mesh position={[-0.36, 0.2, 5.4]}>
            <boxGeometry args={[0.1, 0.14, 6.4]} />
            <meshBasicMaterial color={accent} transparent opacity={0.68} toneMapped={false} />
          </mesh>
          <mesh position={[0.36, 0.2, 5.4]}>
            <boxGeometry args={[0.1, 0.14, 6.4]} />
            <meshBasicMaterial color={accent} transparent opacity={0.68} toneMapped={false} />
          </mesh>
        </>
      )}
    </group>
  );
}
