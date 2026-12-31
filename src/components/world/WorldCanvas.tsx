'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer, PerformanceMonitor, Stars } from '@react-three/drei';
import { Physics } from '@react-three/rapier';
import * as THREE from 'three';
import { useWorldStore } from '@/stores/useWorldStore';
import Terrain from './Terrain';
import PlayerController, { type PlayerReadout } from './PlayerController';
import CameraRig from './CameraRig';
import NatureProps from './environments/NatureProps';
import NatureFoliage from './environments/NatureFoliage';
import NatureWater from './environments/NatureWater';
import FallsDeck from './environments/FallsDeck';
import NatureWildlife from './environments/NatureWildlife';
import WorldInteractions from './environments/WorldInteractions';
import CollectiblesAndRace from './environments/CollectiblesAndRace';
import TamojitLetters from './environments/TamojitLetters';
import MiniGames from './environments/MiniGames';
import ZoneBeacons from './ZoneBeacons';
import SkyDome from './SkyDome';
import WaterEffects from './WaterEffects';
import WorldPostFX from './WorldPostFX';
import { applySoftPcfShadowPatch } from './environments/softShadows';
import {
  CAMERA_BASE_FOV,
  CAMERA_DISTANCE,
  CAMERA_HEIGHT,
  getSpawnPosition,
} from './vehicles/vehicleMetrics';

interface WorldCanvasProps {
  onReadout?: (readout: PlayerReadout) => void;
}

export default function WorldCanvas({ onReadout }: WorldCanvasProps) {
  const dayPhase = useWorldStore((state) => state.dayPhase);
  const quality = useWorldStore((state) => state.quality);
  const qualityAuto = useWorldStore((state) => state.qualityAuto);
  const setQuality = useWorldStore((state) => state.setQuality);
  const isNight = dayPhase === 'night';
  const isDusk = dayPhase === 'dusk';

  const [spawnX, spawnY, spawnZ] = getSpawnPosition();
  const playerPosRef = useRef(new THREE.Vector3(spawnX, spawnY, spawnZ));
  const playerYawRef = useRef(0);
  const playerSpeedRef = useRef(0);
  const [pageHidden, setPageHidden] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const dpr = quality === 'high' ? 1.5 : quality === 'medium' ? 1.25 : 1;
  const shadowSize = quality === 'high' ? 2048 : quality === 'medium' ? 1024 : 512;
  const shadowRadius = quality === 'high' ? 4.2 : quality === 'medium' ? 2.6 : 1.5;

  // Apply three 0.184-compatible 12-tap Vogel-disk soft shadow patch for High quality
  useEffect(() => {
    if (quality === 'high') {
      applySoftPcfShadowPatch();
    }
  }, [quality]);

  useEffect(() => {
    const onVisibilityChange = () => {
      setPageHidden(document.visibilityState === 'hidden');
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  const fogColor = isNight ? '#0d192c' : isDusk ? '#c98862' : '#b5d6d0';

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
        shadows="percentage"
        dpr={dpr}
        frameloop={pageHidden ? 'never' : 'always'}
        camera={{
          position: [spawnX, spawnY + CAMERA_HEIGHT, spawnZ + CAMERA_DISTANCE],
          fov: CAMERA_BASE_FOV,
          near: 0.2,
          far: 900,
        }}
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
          onIncline={() => {
            if (qualityAuto) setQuality('high', false);
          }}
          onDecline={() => {
            if (qualityAuto) setQuality('low', false);
          }}
          onFallback={() => {
            if (qualityAuto) setQuality('low', false);
          }}
        />
        <SkyDome />
        <fog attach="fog" args={[fogColor, 110, 320]} />

        <hemisphereLight
          args={[
            isNight ? '#60a5fa' : isDusk ? '#fdba74' : '#fef3c7',
            isNight ? '#0a1420' : '#1c3b25',
            isNight ? 0.35 : isDusk ? 0.65 : 0.95,
          ]}
        />
        <directionalLight
          position={isNight ? [-45, 58, -32] : [55, 72, 42]}
          intensity={isNight ? 0.72 : isDusk ? 1.55 : 2.2}
          color={isNight ? '#cbd5e1' : isDusk ? '#fb923c' : '#fff3cf'}
          castShadow
          shadow-mapSize={[shadowSize, shadowSize]}
          shadow-radius={shadowRadius}
          shadow-bias={-0.0004}
          shadow-normalBias={0.04}
          shadow-camera-left={-95}
          shadow-camera-right={95}
          shadow-camera-top={95}
          shadow-camera-bottom={-95}
        />
        <pointLight position={[-14, 8, -14]} intensity={0.4} color="#6ee7b7" />

        {/* Procedural environment avoids external HDRI CDN fetches */}
        <Environment resolution={128} frames={1}>
          <Lightformer intensity={2} position={[0, 8, 6]} scale={[14, 6, 1]} color="#fef3c7" />
          <Lightformer intensity={1.2} position={[-8, 3, -4]} scale={[10, 4, 1]} color="#6ee7b7" />
        </Environment>

        {(isNight || isDusk) && (
          <Stars radius={140} depth={60} count={1200} factor={3.2} saturation={0} fade speed={0.4} />
        )}

        <Suspense fallback={null}>
          <Physics gravity={[0, -20, 0]} paused={pageHidden}>
            <Terrain />
            <NatureProps visible />
            <NatureFoliage visible />
            <NatureWater visible />
            <FallsDeck visible />
            <NatureWildlife visible />
            <WorldInteractions />
            <CollectiblesAndRace playerPosRef={playerPosRef} />
            <TamojitLetters />
            <MiniGames playerPosRef={playerPosRef} />
            <ZoneBeacons playerPosRef={playerPosRef} />
            <WaterEffects
              playerPosRef={playerPosRef}
              playerYawRef={playerYawRef}
              visible
            />
            <PlayerController
              playerPosRef={playerPosRef}
              playerYawRef={playerYawRef}
              playerSpeedRef={playerSpeedRef}
              onReadout={onReadout}
            />
          </Physics>
        </Suspense>

        <CameraRig
          playerPosRef={playerPosRef}
          playerYawRef={playerYawRef}
          playerSpeedRef={playerSpeedRef}
        />

        <WorldPostFX quality={quality} />
      </Canvas>
    </div>
  );
}
