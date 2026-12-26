'use client';

import { useEffect, useRef } from 'react';
import { useWorldStore } from '@/stores/useWorldStore';
import { worldLiveState } from './worldLiveState';
import { CAMP_CENTER, LAKE_CENTER, WATERFALL_POS } from './worldObstacles';

interface AudioGraph {
  ctx: AudioContext;
  masterGain: GainNode;
  natureGain: GainNode;
  roverOsc: OscillatorNode;
  roverFilter: BiquadFilterNode;
  roverGain: GainNode;
  waterGain: GainNode;
  fireGain: GainNode;
}

const NATURE_CHORD_HZ = [174.61, 220.0, 261.63, 329.63]; // Warm Fmaj7 pad

function createSoftWindBuffer(ctx: AudioContext, seconds = 3): AudioBuffer {
  const length = ctx.sampleRate * seconds;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Smooth Brownian noise — soft breeze through leaves
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.015 * white) / 1.015;
    data[i] = last * 3.0;
  }
  return buffer;
}

function initAudioGraph(): AudioGraph | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  const ctx = new AudioCtx();
  const masterGain = ctx.createGain();
  masterGain.gain.value = 0.0001;
  masterGain.connect(ctx.destination);

  const natureGain = ctx.createGain();
  natureGain.gain.value = 1;
  natureGain.connect(masterGain);

  const wind = ctx.createBufferSource();
  wind.buffer = createSoftWindBuffer(ctx, 4);
  wind.loop = true;
  const windFilter = ctx.createBiquadFilter();
  windFilter.type = 'lowpass';
  windFilter.frequency.value = 260;
  windFilter.Q.value = 0.6;
  const windLfo = ctx.createOscillator();
  windLfo.frequency.value = 0.11;
  const windLfoDepth = ctx.createGain();
  windLfoDepth.gain.value = 110;
  windLfo.connect(windLfoDepth);
  windLfoDepth.connect(windFilter.frequency);
  windLfo.start();
  const windGain = ctx.createGain();
  windGain.gain.value = 0.16;
  wind.connect(windFilter);
  windFilter.connect(windGain);
  windGain.connect(natureGain);
  wind.start();

  NATURE_CHORD_HZ.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = idx === 0 ? 0.045 : 0.025;
    osc.connect(g);
    g.connect(natureGain);
    osc.start();
  });

  // Rover warm low rumble linked to actual velocity
  const roverOsc = ctx.createOscillator();
  roverOsc.type = 'sawtooth';
  roverOsc.frequency.value = 46;
  const roverFilter = ctx.createBiquadFilter();
  roverFilter.type = 'lowpass';
  roverFilter.frequency.value = 120;
  roverFilter.Q.value = 1.4;
  const roverGain = ctx.createGain();
  roverGain.gain.value = 0.0;
  roverOsc.connect(roverFilter);
  roverFilter.connect(roverGain);
  roverGain.connect(natureGain);
  roverOsc.start();

  // Proximity waterfall / lake running water ambience
  const waterSrc = ctx.createBufferSource();
  waterSrc.buffer = createSoftWindBuffer(ctx, 4);
  waterSrc.loop = true;
  const waterFilter = ctx.createBiquadFilter();
  waterFilter.type = 'bandpass';
  waterFilter.frequency.value = 680;
  waterFilter.Q.value = 0.7;
  const waterGain = ctx.createGain();
  waterGain.gain.value = 0.0;
  waterSrc.connect(waterFilter);
  waterFilter.connect(waterGain);
  waterGain.connect(natureGain);
  waterSrc.start();

  // Proximity campfire warm hiss & crackle bed
  const fireSrc = ctx.createBufferSource();
  fireSrc.buffer = createSoftWindBuffer(ctx, 3);
  fireSrc.loop = true;
  const fireFilter = ctx.createBiquadFilter();
  fireFilter.type = 'bandpass';
  fireFilter.frequency.value = 1150;
  fireFilter.Q.value = 1.6;
  const fireGain = ctx.createGain();
  fireGain.gain.value = 0.0;
  fireSrc.connect(fireFilter);
  fireFilter.connect(fireGain);
  fireGain.connect(natureGain);
  fireSrc.start();

  return {
    ctx,
    masterGain,
    natureGain,
    roverOsc,
    roverFilter,
    roverGain,
    waterGain,
    fireGain,
  };
}

function playBirdChirp(graph: AudioGraph) {
  const { ctx, natureGain } = graph;
  const now = ctx.currentTime;
  const base = 1750 + Math.random() * 900;

  for (let note = 0; note < 2; note++) {
    const start = now + note * 0.14;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, start);
    osc.frequency.exponentialRampToValueAtTime(base * (note === 0 ? 1.32 : 1.15), start + 0.09);

    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(0.032, start + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);

    osc.connect(g);
    g.connect(natureGain);
    osc.start(start);
    osc.stop(start + 0.12);
  }
}

function playChime(graph: AudioGraph, frequency: number, duration = 0.24) {
  const { ctx, masterGain } = graph;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(frequency, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(frequency * 1.18, ctx.currentTime + duration);

  gain.gain.setValueAtTime(0.0001, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.09, ctx.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

  osc.connect(gain);
  gain.connect(masterGain);
  osc.start();
  osc.stop(ctx.currentTime + duration + 0.02);
}

function playImpact(graph: AudioGraph, intensity: number) {
  const { ctx, masterGain } = graph;
  const now = ctx.currentTime;
  const duration = 0.18;

  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'sine';
  filter.type = 'lowpass';
  filter.frequency.value = 280;
  filter.Q.value = 1.2;

  osc.frequency.setValueAtTime(140, now);
  osc.frequency.exponentialRampToValueAtTime(40, now + duration);

  const peak = Math.min(0.45, 0.15 + intensity * 0.3);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peak, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  osc.start(now);
  osc.stop(now + duration + 0.03);
}

function playJump(graph: AudioGraph) {
  const { ctx, masterGain } = graph;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(150, now);
  osc.frequency.exponentialRampToValueAtTime(360, now + 0.18);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.09, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(now);
  osc.stop(now + 0.24);
}

function playSplash(graph: AudioGraph, intensity = 1) {
  const { ctx, masterGain } = graph;
  const now = ctx.currentTime;
  const duration = 0.45;
  const buffer = createSoftWindBuffer(ctx, 1);
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1400, now);
  filter.frequency.exponentialRampToValueAtTime(320, now + duration);
  filter.Q.value = 1.1;

  const gain = ctx.createGain();
  const peak = Math.min(0.42, 0.16 + intensity * 0.22);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peak, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  src.start(now);
  src.stop(now + duration + 0.03);
}

function playBoostPad(graph: AudioGraph) {
  const { ctx, masterGain } = graph;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(280, now);
  osc.frequency.exponentialRampToValueAtTime(680, now + 0.28);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.11, now + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(now);
  osc.stop(now + 0.36);
}

export default function AudioManager() {
  const soundEnabled = useWorldStore((state) => state.soundEnabled);
  const openPanel = useWorldStore((state) => state.openPanel);
  const lastCollision = useWorldStore((state) => state.lastCollision);

  const graphRef = useRef<AudioGraph | null>(null);
  const prevPanelRef = useRef<string | null>(null);
  const prevCollisionIdRef = useRef<number>(0);
  const prevJumpRef = useRef<number>(worldLiveState.jumpCounter);
  const prevSplashRef = useRef<number>(worldLiveState.waterEntryCounter);
  const prevBoostPadRef = useRef<number>(worldLiveState.boostPadCounter);
  const prevCollectRef = useRef<number>(worldLiveState.collectCounter);
  const prevCheckpointRef = useRef<number>(worldLiveState.checkpointCounter);

  useEffect(() => {
    if (!soundEnabled) {
      const g = graphRef.current;
      if (g) {
        g.masterGain.gain.setTargetAtTime(0.0001, g.ctx.currentTime, 0.15);
      }
      return;
    }

    if (!graphRef.current) {
      graphRef.current = initAudioGraph();
    }

    const g = graphRef.current;
    if (!g) return;

    if (g.ctx.state === 'suspended') {
      void g.ctx.resume();
    }

    g.masterGain.gain.setTargetAtTime(0.62, g.ctx.currentTime, 0.22);
  }, [soundEnabled]);

  useEffect(() => {
    if (!soundEnabled) return;

    const timer = window.setInterval(() => {
      const g = graphRef.current;
      if (!g || g.ctx.state !== 'running') return;

      const now = g.ctx.currentTime;
      const speedNorm = Math.min(1, worldLiveState.speed / 31);
      const boostBump = worldLiveState.boosting ? 0.22 : 0;

      g.roverOsc.frequency.setTargetAtTime(44 + speedNorm * 85 + boostBump * 35, now, 0.08);
      g.roverFilter.frequency.setTargetAtTime(110 + speedNorm * 280 + boostBump * 120, now, 0.08);
      g.roverGain.gain.setTargetAtTime(0.035 + speedNorm * 0.11, now, 0.08);

      const px = worldLiveState.playerX;
      const pz = worldLiveState.playerZ;
      const distWaterfall = Math.hypot(px - WATERFALL_POS.x, pz - WATERFALL_POS.z);
      const distLake = Math.hypot(px - LAKE_CENTER.x, pz - LAKE_CENTER.z);
      const waterDist = Math.min(distWaterfall, distLake);
      const waterProx = Math.max(0, 1 - waterDist / 46);
      g.waterGain.gain.setTargetAtTime(waterProx * waterProx * 0.28, now, 0.12);

      const distCamp = Math.hypot(px - CAMP_CENTER.x, pz - CAMP_CENTER.z);
      const fireProx = Math.max(0, 1 - distCamp / 26);
      const crackle = fireProx > 0.05 ? 0.75 + Math.random() * 0.5 : 0;
      g.fireGain.gain.setTargetAtTime(fireProx * fireProx * 0.22 * crackle, now, 0.08);

      if (worldLiveState.jumpCounter !== prevJumpRef.current) {
        prevJumpRef.current = worldLiveState.jumpCounter;
        playJump(g);
      }

      if (worldLiveState.waterEntryCounter !== prevSplashRef.current) {
        prevSplashRef.current = worldLiveState.waterEntryCounter;
        playSplash(g, Math.min(1, worldLiveState.waterEntrySpeed / 16));
      }

      if (worldLiveState.boostPadCounter !== prevBoostPadRef.current) {
        prevBoostPadRef.current = worldLiveState.boostPadCounter;
        playBoostPad(g);
      }

      if (worldLiveState.collectCounter !== prevCollectRef.current) {
        prevCollectRef.current = worldLiveState.collectCounter;
        playChime(g, 783.99, 0.28);
      }

      if (worldLiveState.checkpointCounter !== prevCheckpointRef.current) {
        prevCheckpointRef.current = worldLiveState.checkpointCounter;
        playChime(g, 587.33, 0.22);
      }
    }, 60);

    return () => window.clearInterval(timer);
  }, [soundEnabled]);

  useEffect(() => {
    if (!soundEnabled) return;
    const birdTimer = window.setInterval(() => {
      const g = graphRef.current;
      if (!g || g.ctx.state !== 'running') return;
      if (Math.random() > 0.35) {
        playBirdChirp(g);
      }
    }, 3400);

    return () => window.clearInterval(birdTimer);
  }, [soundEnabled]);

  useEffect(() => {
    if (openPanel && openPanel !== prevPanelRef.current && soundEnabled && graphRef.current) {
      playChime(graphRef.current, 523.25, 0.22);
    }
    prevPanelRef.current = openPanel;
  }, [openPanel, soundEnabled]);

  useEffect(() => {
    if (!lastCollision || lastCollision.id === prevCollisionIdRef.current) return;
    prevCollisionIdRef.current = lastCollision.id;
    if (!soundEnabled || !graphRef.current) return;
    playImpact(graphRef.current, lastCollision.intensity);
  }, [lastCollision, soundEnabled]);

  useEffect(() => {
    const onVisibility = () => {
      const g = graphRef.current;
      if (!g) return;
      if (document.visibilityState === 'hidden') {
        g.masterGain.gain.setTargetAtTime(0.0001, g.ctx.currentTime, 0.08);
      } else if (useWorldStore.getState().soundEnabled) {
        g.masterGain.gain.setTargetAtTime(0.62, g.ctx.currentTime, 0.2);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    return () => {
      if (graphRef.current) {
        void graphRef.current.ctx.close();
        graphRef.current = null;
      }
    };
  }, []);

  return null;
}
