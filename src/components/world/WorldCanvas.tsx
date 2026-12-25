'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer, PerformanceMonitor, Stars } from '@react-three/drei';
import { Physics } from '@react-three/rapier';
import * as THREE from 'three';
import { useThemeStore } from '@/stores/useThemeStore';
import Terrain from './Terrain';
import PlayerController, { type PlayerReadout } from './PlayerController';
import CameraRig from './CameraRig';
import NatureProps from './environments/NatureProps';
import TronProps from './environments/TronProps';
import ZoneBeacons from './ZoneBeacons';

interface WorldCanvasProps {
  onReadout?: (readout: PlayerReadout) => void;
}

export default function WorldCanvas({ onReadout }: WorldCanvasProps) {
  const theme = useThemeStore((state) => state.theme);
  const isNature = theme === 'nature';

  const playerPosRef = useRef(new THREE.Vector3(0, 1, 0));
  const playerYawRef = useRef(0);
  const [pageHidden, setPageHidden] = useState(false);
  const [dpr, setDpr] = useState(1.5);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const onVisibilityChange = () => {
      setPageHidden(document.visibilityState === 'hidden');
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  const bgColor = isNature ? '#1b3826' : '#040712';
  const fogColor = isNature ? '#254a32' : '#050918';

  if (contextLost) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[var(--bg)] px-6 text-center">
        <div className="panel max-w-md p-8">
          <h2 className="text-xl font-semibold text-[var(--text-primary)]">Graphics context lost</h2>
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            Your GPU paused the 3D scene. Reload to restore the interactive world.
          </p>
          <button
            type="button"
            onClick={() => setContextLost(false)}
            className="btn-cyber mt-6 cursor-pointer"
          >
            Reload 3D World
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 h-full w-full">
      <Canvas
        shadows
        dpr={dpr}
        frameloop={pageHidden ? 'never' : 'always'}
        camera={{ position: [0, 6.2, 12], fov: 52, near: 0.1, far: 250 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          const canvas = gl.domElement;
          const handleLost = (e: Event) => {
            e.preventDefault();
            setContextLost(true);
          };
          const handleRestored = () => {
            setContextLost(false);
          };
          canvas.addEventListener('webglcontextlost', handleLost, false);
          canvas.addEventListener('webglcontextrestored', handleRestored, false);
        }}
      >
        <PerformanceMonitor
          onIncline={() => setDpr(1.75)}
          onDecline={() => setDpr(1)}
        />
        {/* Background and fog update live without remounting Canvas */}
        <color attach="background" args={[bgColor]} />
        <fog attach="fog" args={[fogColor, 26, 95]} />

        {/* Theme-aware lighting */}
        <hemisphereLight
          args={[
            isNature ? '#fef3c7' : '#0ea5e9',
            isNature ? '#1c3b25' : '#050710',
            isNature ? 0.9 : 0.45,
          ]}
        />
        <directionalLight
          position={isNature ? [22, 32, 18] : [14, 24, 16]}
          intensity={isNature ? 2.1 : 1.1}
          color={isNature ? '#fff3cf' : '#7cf7ff'}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-35}
          shadow-camera-right={35}
          shadow-camera-top={35}
          shadow-camera-bottom={-35}
        />
        <pointLight
          position={[-14, 8, -14]}
          intensity={isNature ? 0.4 : 1.6}
          color={isNature ? '#6ee7b7' : '#ff6b1a'}
        />

        {/* Procedural environment avoids external HDRI CDN fetches */}
        <Environment resolution={128} frames={1}>
          <Lightformer
            intensity={isNature ? 2 : 1.8}
            position={[0, 8, 6]}
            scale={[14, 6, 1]}
            color={isNature ? '#fef3c7' : '#00f5ff'}
          />
          <Lightformer
            intensity={1.2}
            position={[-8, 3, -4]}
            scale={[10, 4, 1]}
            color={isNature ? '#6ee7b7' : '#ff6b1a'}
          />
        </Environment>

        {!isNature && (
          <Stars radius={90} depth={40} count={1800} factor={3.2} saturation={0} fade speed={0.4} />
        )}

        <Suspense fallback={null}>
          {/* Single persistent Physics world — never keyed on theme */}
          <Physics gravity={[0, -20, 0]} paused={pageHidden}>
            <Terrain />
            <NatureProps visible={isNature} />
            <TronProps visible={!isNature} />
            <ZoneBeacons playerPosRef={playerPosRef} />
            <PlayerController
              playerPosRef={playerPosRef}
              playerYawRef={playerYawRef}
              onReadout={onReadout}
            />
          </Physics>
        </Suspense>

        <CameraRig playerPosRef={playerPosRef} playerYawRef={playerYawRef} />
      </Canvas>
    </div>
  );
}
