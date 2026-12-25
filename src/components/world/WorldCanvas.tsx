'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer, PerformanceMonitor, Stars } from '@react-three/drei';
import { Physics } from '@react-three/rapier';
import * as THREE from 'three';
import { useThemeStore } from '@/stores/useThemeStore';
import { useWorldStore } from '@/stores/useWorldStore';
import Terrain from './Terrain';
import PlayerController, { type PlayerReadout } from './PlayerController';
import CameraRig from './CameraRig';
import NatureProps from './environments/NatureProps';
import NatureFoliage from './environments/NatureFoliage';
import NatureWater from './environments/NatureWater';
import NatureWildlife from './environments/NatureWildlife';
import TronProps from './environments/TronProps';
import TronMegacity from './environments/TronMegacity';
import TronPostFX from './environments/TronPostFX';
import WorldInteractions from './environments/WorldInteractions';
import CollectiblesAndRace from './environments/CollectiblesAndRace';
import TamojitLetters from './environments/TamojitLetters';
import MiniGames from './environments/MiniGames';
import ZoneBeacons from './ZoneBeacons';
import SkyDome from './SkyDome';
import WaterEffects from './WaterEffects';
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
  const theme = useThemeStore((state) => state.theme);
  const dayPhase = useWorldStore((state) => state.dayPhase);
  const isNature = theme === 'nature';
  const isNight = isNature && dayPhase === 'night';
  const isDusk = isNature && dayPhase === 'dusk';

  const [spawnX, spawnY, spawnZ] = getSpawnPosition();
  const playerPosRef = useRef(new THREE.Vector3(spawnX, spawnY, spawnZ));
  const playerYawRef = useRef(0);
  const playerSpeedRef = useRef(0);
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

  const fogColor = isNature
    ? isNight
      ? '#0d192c'
      : isDusk
        ? '#c98862'
        : '#b5d6d0'
    : '#061124';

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
          onIncline={() => setDpr(1.75)}
          onDecline={() => setDpr(1)}
        />
        {/* Sky dome + distant skyline / sun / clouds */}
        <SkyDome isNature={isNature} />
        <fog attach="fog" args={[fogColor, isNature ? 110 : 95, isNature ? 320 : 300]} />

        {/* Theme-aware lighting */}
        <hemisphereLight
          args={[
            isNature ? (isNight ? '#60a5fa' : isDusk ? '#fdba74' : '#fef3c7') : '#0ea5e9',
            isNature ? (isNight ? '#0a1420' : '#1c3b25') : '#050710',
            isNature ? (isNight ? 0.35 : isDusk ? 0.65 : 0.95) : 0.45,
          ]}
        />
        <directionalLight
          position={isNature ? (isNight ? [-45, 58, -32] : [55, 72, 42]) : [40, 60, 40]}
          intensity={isNature ? (isNight ? 0.72 : isDusk ? 1.55 : 2.2) : 1.1}
          color={isNature ? (isNight ? '#cbd5e1' : isDusk ? '#fb923c' : '#fff3cf') : '#7cf7ff'}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-95}
          shadow-camera-right={95}
          shadow-camera-top={95}
          shadow-camera-bottom={-95}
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

        {(!isNature || isNight || isDusk) && (
          <Stars
            radius={140}
            depth={60}
            count={isNature ? 1200 : 1800}
            factor={3.2}
            saturation={0}
            fade
            speed={0.4}
          />
        )}

        <Suspense fallback={null}>
          {/* Single persistent Physics world — never keyed on theme */}
          <Physics gravity={[0, -20, 0]} paused={pageHidden}>
            <Terrain />
            <NatureProps visible={isNature} />
            <NatureFoliage visible={isNature} />
            <NatureWater visible={isNature} />
            <NatureWildlife visible={isNature} />
            <TronProps visible={!isNature} />
            <TronMegacity visible={!isNature} />
            <WorldInteractions isNature={isNature} />
            <CollectiblesAndRace playerPosRef={playerPosRef} />
            <TamojitLetters isNature={isNature} />
            <MiniGames isNature={isNature} playerPosRef={playerPosRef} />
            <ZoneBeacons playerPosRef={playerPosRef} />
            <WaterEffects
              playerPosRef={playerPosRef}
              playerYawRef={playerYawRef}
              visible={isNature}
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
        <TronPostFX enabled={!isNature && dpr > 1} />
      </Canvas>
    </div>
  );
}
