'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import { ROVER_METRICS, ROVER_WHEEL_RADIUS } from './vehicleMetrics';

interface RoverProps {
  speedRef: React.MutableRefObject<number>;
  steerRef: React.MutableRefObject<number>;
}

const WHEEL_RADIUS = ROVER_WHEEL_RADIUS;
const WHEEL_POSITIONS: Array<{ pos: [number, number, number]; front: boolean; side: number }> = [
  { pos: [-0.98, WHEEL_RADIUS, -1.2], front: true, side: -1 },
  { pos: [0.98, WHEEL_RADIUS, -1.2], front: true, side: 1 },
  { pos: [-0.98, WHEEL_RADIUS, 1.18], front: false, side: -1 },
  { pos: [0.98, WHEEL_RADIUS, 1.18], front: false, side: 1 },
];

export default function Rover({ speedRef, steerRef }: RoverProps) {
  const wheelSpinRefs = useRef<Array<THREE.Group | null>>([]);
  const frontSteerRefs = useRef<Array<THREE.Group | null>>([]);

  // Sculpted side-profile SUV body (beveled ExtrudeGeometry oriented along Z)
  const { bodyGeo, roofGeo, windshieldGeo } = useMemo(() => {
    const bodyShape = new THREE.Shape();
    bodyShape.moveTo(-1.82, 0.38);
    bodyShape.lineTo(1.78, 0.38);
    bodyShape.lineTo(1.86, 0.56);
    bodyShape.lineTo(1.84, 0.96);
    bodyShape.lineTo(1.24, 1.02);
    bodyShape.lineTo(0.84, 1.06);
    bodyShape.lineTo(-1.12, 1.04);
    bodyShape.lineTo(-1.78, 0.96);
    bodyShape.lineTo(-1.88, 0.72);
    bodyShape.lineTo(-1.82, 0.38);

    const extrudedBody = new THREE.ExtrudeGeometry(bodyShape, {
      depth: 1.62,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.08,
      bevelSegments: 4,
    });
    // Center width along X, align length along Z (-Z front)
    extrudedBody.translate(0, 0, -0.81);
    extrudedBody.rotateY(Math.PI / 2);
    extrudedBody.computeVertexNormals();

    // Sculpted cabin greenhouse with sloped windshield & crisp rear pillar
    const cabinShape = new THREE.Shape();
    cabinShape.moveTo(-1.58, 1.0);
    cabinShape.lineTo(0.76, 1.0);
    cabinShape.lineTo(0.28, 1.66);
    cabinShape.lineTo(-1.42, 1.66);
    cabinShape.lineTo(-1.58, 1.0);

    const extrudedRoof = new THREE.ExtrudeGeometry(cabinShape, {
      depth: 1.44,
      bevelEnabled: true,
      bevelThickness: 0.07,
      bevelSize: 0.06,
      bevelSegments: 3,
    });
    extrudedRoof.translate(0, 0, -0.72);
    extrudedRoof.rotateY(Math.PI / 2);
    extrudedRoof.computeVertexNormals();

    // Clean recessed front windshield plate
    const windGeo = new THREE.BoxGeometry(1.38, 0.58, 0.06);

    return { bodyGeo: extrudedBody, roofGeo: extrudedRoof, windshieldGeo: windGeo };
  }, []);

  useEffect(() => {
    return () => {
      bodyGeo.dispose();
      roofGeo.dispose();
      windshieldGeo.dispose();
    };
  }, [bodyGeo, roofGeo, windshieldGeo]);

  useFrame((_, delta) => {
    const spin = (speedRef.current / WHEEL_RADIUS) * delta;
    for (const wheel of wheelSpinRefs.current) {
      if (wheel) wheel.rotation.x -= spin;
    }
    const targetSteer = steerRef.current * 0.36;
    for (const pivot of frontSteerRefs.current) {
      if (pivot) pivot.rotation.y += (targetSteer - pivot.rotation.y) * Math.min(1, delta * 12);
    }
  });

  return (
    <group>
      {/* Soft grounded contact shadow above spawn stone plaza */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, ROVER_METRICS.shadowY, 0]}>
        <circleGeometry args={[2.05, 32]} />
        <meshBasicMaterial color="#09120c" transparent opacity={0.44} depthWrite={false} />
      </mesh>

      {/* Beveled sculpted SUV lower body (warm sunset copper) */}
      <mesh geometry={bodyGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#c85f1c" roughness={0.32} metalness={0.45} />
      </mesh>

      {/* Lower matte obsidian rock-cladding rocker & skid plate */}
      <mesh position={[0, 0.38, 0]} castShadow>
        <boxGeometry args={[1.66, 0.16, 3.45]} />
        <meshStandardMaterial color="#181c1a" roughness={0.85} metalness={0.3} />
      </mesh>

      {/* Side running boards / step rails */}
      <mesh position={[-0.96, 0.34, 0]}>
        <boxGeometry args={[0.16, 0.06, 1.85]} />
        <meshStandardMaterial color="#272c2a" roughness={0.65} metalness={0.55} />
      </mesh>
      <mesh position={[0.96, 0.34, 0]}>
        <boxGeometry args={[0.16, 0.06, 1.85]} />
        <meshStandardMaterial color="#272c2a" roughness={0.65} metalness={0.55} />
      </mesh>

      {/* Sculpted cabin greenhouse (warm cream contrast roof) */}
      <mesh geometry={roofGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#ede4d3" roughness={0.36} metalness={0.18} />
      </mesh>

      {/* Hood power-dome vent detailing */}
      <mesh position={[0, 1.13, -1.16]}>
        <boxGeometry args={[0.96, 0.05, 0.72]} />
        <meshStandardMaterial color="#b35316" roughness={0.35} metalness={0.48} />
      </mesh>
      <mesh position={[-0.3, 1.16, -1.1]}>
        <boxGeometry args={[0.2, 0.02, 0.32]} />
        <meshStandardMaterial color="#181c1a" roughness={0.8} />
      </mesh>
      <mesh position={[0.3, 1.16, -1.1]}>
        <boxGeometry args={[0.2, 0.02, 0.32]} />
        <meshStandardMaterial color="#181c1a" roughness={0.8} />
      </mesh>

      {/* Glossy dark tinted windshield */}
      <mesh geometry={windshieldGeo} position={[0, 1.38, -0.58]} rotation={[-0.6, 0, 0]}>
        <meshStandardMaterial color="#0f2826" roughness={0.06} metalness={0.9} />
      </mesh>

      {/* Continuous tinted side windows with B/C pillar dividers */}
      {[-0.785, 0.785].map((sx, sIdx) => (
        <group key={`side-win-${sIdx}`}>
          <mesh position={[sx, 1.38, 0.56]}>
            <boxGeometry args={[0.04, 0.42, 1.72]} />
            <meshStandardMaterial color="#0f2826" roughness={0.08} metalness={0.88} />
          </mesh>
          {/* Pillar dividers */}
          <mesh position={[sx + (sx > 0 ? 0.015 : -0.015), 1.38, 0.32]}>
            <boxGeometry args={[0.03, 0.45, 0.08]} />
            <meshStandardMaterial color="#1f2523" roughness={0.5} metalness={0.4} />
          </mesh>
          <mesh position={[sx + (sx > 0 ? 0.015 : -0.015), 1.38, 0.98]}>
            <boxGeometry args={[0.03, 0.45, 0.08]} />
            <meshStandardMaterial color="#1f2523" roughness={0.5} metalness={0.4} />
          </mesh>
          {/* Door handles */}
          <mesh position={[sx + (sx > 0 ? 0.12 : -0.12), 0.9, -0.12]}>
            <boxGeometry args={[0.04, 0.05, 0.18]} />
            <meshStandardMaterial color="#1e2220" roughness={0.5} metalness={0.6} />
          </mesh>
          <mesh position={[sx + (sx > 0 ? 0.12 : -0.12), 0.9, 0.78]}>
            <boxGeometry args={[0.04, 0.05, 0.18]} />
            <meshStandardMaterial color="#1e2220" roughness={0.5} metalness={0.6} />
          </mesh>
        </group>
      ))}

      {/* Rear tinted tailgate glass */}
      <mesh position={[0, 1.38, 1.56]} rotation={[0.24, 0, 0]}>
        <boxGeometry args={[1.34, 0.42, 0.06]} />
        <meshStandardMaterial color="#0f2826" roughness={0.08} metalness={0.88} />
      </mesh>

      {/* Flared matte wheel arches */}
      {WHEEL_POSITIONS.map((w, i) => (
        <mesh
          key={`flare-${i}`}
          position={[w.side * 0.89, 0.74, w.pos[2]]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
        >
          <cylinderGeometry args={[0.53, 0.53, 0.24, 16, 1, false, 0, Math.PI]} />
          <meshStandardMaterial color="#1e2321" roughness={0.78} metalness={0.28} />
        </mesh>
      ))}

      {/* Front sculpted bumper, brushed skid plate & bull bar */}
      <mesh position={[0, 0.48, -1.9]} castShadow>
        <boxGeometry args={[1.76, 0.24, 0.24]} />
        <meshStandardMaterial color="#1c211f" roughness={0.6} metalness={0.55} />
      </mesh>
      <mesh position={[0, 0.34, -1.88]}>
        <boxGeometry args={[1.08, 0.1, 0.22]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.8} />
      </mesh>
      <mesh position={[0, 0.76, -1.97]} castShadow>
        <boxGeometry args={[0.96, 0.07, 0.07]} />
        <meshStandardMaterial color="#272c2a" roughness={0.4} metalness={0.75} />
      </mesh>

      {/* Slatted matte grille */}
      <mesh position={[0, 0.76, -1.86]}>
        <boxGeometry args={[0.96, 0.28, 0.05]} />
        <meshStandardMaterial color="#111514" roughness={0.85} metalness={0.3} />
      </mesh>
      {[-0.24, -0.08, 0.08, 0.24].map((gx) => (
        <mesh key={gx} position={[gx, 0.76, -1.89]}>
          <boxGeometry args={[0.04, 0.22, 0.03]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.85} />
        </mesh>
      ))}

      {/* Sculpted LED headlights + fog lights */}
      {[-0.64, 0.64].map((hx) => (
        <group key={hx}>
          <mesh position={[hx, 0.78, -1.87]}>
            <boxGeometry args={[0.3, 0.17, 0.06]} />
            <meshStandardMaterial color="#fffbeb" emissive="#fef3c7" emissiveIntensity={2.0} />
          </mesh>
          <mesh position={[hx * 0.96, 0.48, -2.02]}>
            <boxGeometry args={[0.16, 0.08, 0.03]} />
            <meshStandardMaterial color="#fffbeb" emissive="#fbbf24" emissiveIntensity={1.6} />
          </mesh>
        </group>
      ))}

      {/* Rear bumper, dual exhaust tips & LED taillights */}
      <mesh position={[0, 0.46, 1.88]} castShadow>
        <boxGeometry args={[1.74, 0.22, 0.22]} />
        <meshStandardMaterial color="#1c211f" roughness={0.6} metalness={0.55} />
      </mesh>
      {[-0.56, 0.56].map((ex) => (
        <mesh key={ex} position={[ex, 0.34, 1.98]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 0.16, 10]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.22} metalness={0.92} />
        </mesh>
      ))}
      {[-0.66, 0.66].map((tx) => (
        <mesh key={tx} position={[tx, 0.84, 1.86]}>
          <boxGeometry args={[0.24, 0.32, 0.06]} />
          <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={1.6} />
        </mesh>
      ))}

      {/* Rear-mounted spare wheel with alloy cover */}
      <group position={[0, 0.94, 1.94]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.38, 0.38, 0.24, 20]} />
          <meshStandardMaterial color="#161918" roughness={0.92} />
        </mesh>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.26, 0.26, 0.26, 16]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.28} metalness={0.85} />
        </mesh>
      </group>

      {/* Aerodynamic side mirrors */}
      {[-0.98, 0.98].map((mx) => (
        <mesh key={mx} position={[mx, 1.18, -0.58]} castShadow>
          <boxGeometry args={[0.22, 0.12, 0.16]} />
          <meshStandardMaterial color="#1e2220" roughness={0.45} metalness={0.5} />
        </mesh>
      ))}

      {/* Roof rack rails + amber expedition light bar */}
      {[-0.58, 0.58].map((rx) => (
        <mesh key={rx} position={[rx, 1.78, 0.45]} castShadow>
          <boxGeometry args={[0.07, 0.07, 1.65]} />
          <meshStandardMaterial color="#272c2a" roughness={0.45} metalness={0.7} />
        </mesh>
      ))}
      <mesh position={[0, 1.8, -0.35]}>
        <boxGeometry args={[1.08, 0.08, 0.12]} />
        <meshStandardMaterial color="#fffbeb" emissive="#fbbf24" emissiveIntensity={1.8} />
      </mesh>
      <mesh position={[0, 1.8, 0.65]} castShadow>
        <boxGeometry args={[1.06, 0.16, 1.05]} />
        <meshStandardMaterial color="#3b2f26" roughness={0.75} metalness={0.35} />
      </mesh>

      {/* Detailed wheels: thick rubber tread + 5-spoke metallic alloy rims */}
      {WHEEL_POSITIONS.map((w, index) => (
        <group
          key={index}
          position={w.pos}
          ref={(el) => {
            if (w.front) frontSteerRefs.current[index] = el;
          }}
        >
          <group
            ref={(el) => {
              wheelSpinRefs.current[index] = el;
            }}
          >
            {/* Outer rubber tire */}
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[WHEEL_RADIUS, WHEEL_RADIUS, 0.34, 22]} />
              <meshStandardMaterial color="#161817" roughness={0.94} metalness={0.04} />
            </mesh>
            {/* Sidewall shoulder torus */}
            <mesh position={[w.side * 0.12, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[WHEEL_RADIUS - 0.06, 0.065, 10, 22]} />
              <meshStandardMaterial color="#1e201f" roughness={0.92} />
            </mesh>
            {/* Recessed alloy rim barrel */}
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.25, 0.25, 0.36, 16]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.9} />
            </mesh>
            {/* Five spoke bars so wheel spin reads crisp & realistic */}
            {[0, 1, 2, 3, 4].map((spoke) => (
              <mesh
                key={spoke}
                position={[w.side * 0.175, 0, 0]}
                rotation={[(spoke / 5) * Math.PI * 2, 0, 0]}
              >
                <boxGeometry args={[0.04, 0.44, 0.06]} />
                <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.8} />
              </mesh>
            ))}
            {/* Center hub cap */}
            <mesh position={[w.side * 0.185, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.075, 0.075, 0.04, 12]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.2} metalness={0.95} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}
