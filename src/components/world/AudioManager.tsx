'use client';

import { useEffect, useRef } from 'react';
import { useThemeStore } from '@/stores/useThemeStore';
import { useWorldStore } from '@/stores/useWorldStore';
import { worldLiveState } from './worldLiveState';
import { CAMP_CENTER, LAKE_CENTER, WATERFALL_POS } from './worldObstacles';

interface AudioGraph {
  ctx: AudioContext;
  masterGain: GainNode;
  natureGain: GainNode;
  tronGain: GainNode;
  // Physics-linked engine oscillators
  roverOsc: OscillatorNode;
  roverFilter: BiquadFilterNode;
  roverGain: GainNode;
  bikeOsc: OscillatorNode;
  bikeHarmonic: OscillatorNode;
  bikeFilter: BiquadFilterNode;
  bikeGain: GainNode;
  // Proximity environmental audio (Nature)
  waterGain: GainNode;
  fireGain: GainNode;
  // Tron synthwave sequencer targets
  tronBassOsc: OscillatorNode;
  tronArpOsc: OscillatorNode;
  tronArpGain: GainNode;
}

const NATURE_CHORD_HZ = [174.61, 220.0, 261.63, 329.63]; // Warm Fmaj7 pad
const TRON_BASS_SEQ = [55.0, 55.0, 43.65, 49.0, 41.2, 41.2, 49.0, 55.0]; // A1 -> F1 -> G1 -> E1
const TRON_ARP_SEQ = [220, 261.63, 329.63, 392.0, 440.0, 392.0, 329.63, 261.63]; // Am7 shimmer

function createSoftWindBuffer(ctx: AudioContext, seconds = 3): AudioBuffer {
  const length = ctx.sampleRate * seconds;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Smooth Brownian noise — feels like soft breeze through leaves, never harsh static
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

  // ================= NATURE BUS (breeze + warm harmonic pad + birds) =================
  const natureGain = ctx.createGain();
  natureGain.gain.value = 0;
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

  // Soothing ambient harmonic chord pad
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

  // Rover engine (warm low rumble linked to actual velocity)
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

  // ================= TRON BUS (synthwave bass pulse + arpeggio + turbine) =================
  const tronGain = ctx.createGain();
  tronGain.gain.value = 0;
  tronGain.connect(masterGain);

  const tronBassOsc = ctx.createOscillator();
  tronBassOsc.type = 'sawtooth';
  tronBassOsc.frequency.value = TRON_BASS_SEQ[0];
  const tronBassFilter = ctx.createBiquadFilter();
  tronBassFilter.type = 'lowpass';
  tronBassFilter.frequency.value = 220;
  tronBassFilter.Q.value = 3.2;
  const tronBassGain = ctx.createGain();
  tronBassGain.gain.value = 0.14;
  tronBassOsc.connect(tronBassFilter);
  tronBassFilter.connect(tronBassGain);
  tronBassGain.connect(tronGain);
  tronBassOsc.start();

  const tronArpOsc = ctx.createOscillator();
  tronArpOsc.type = 'triangle';
  tronArpOsc.frequency.value = TRON_ARP_SEQ[0];
  const tronArpFilter = ctx.createBiquadFilter();
  tronArpFilter.type = 'lowpass';
  tronArpFilter.frequency.value = 1400;
  const tronArpGain = ctx.createGain();
  tronArpGain.gain.value = 0.0001;
  tronArpOsc.connect(tronArpFilter);
  tronArpFilter.connect(tronArpGain);
  tronArpGain.connect(tronGain);
  tronArpOsc.start();

  // Subtle futuristic stereo-like pad
  const tronPad = ctx.createOscillator();
  tronPad.type = 'sine';
  tronPad.frequency.value = 110;
  const tronPadGain = ctx.createGain();
  tronPadGain.gain.value = 0.055;
  tronPad.connect(tronPadGain);
  tronPadGain.connect(tronGain);
  tronPad.start();

  // Light-cycle turbine engine linked to actual velocity
  const bikeOsc = ctx.createOscillator();
  bikeOsc.type = 'sawtooth';
  bikeOsc.frequency.value = 82;
  const bikeHarmonic = ctx.createOscillator();
  bikeHarmonic.type = 'sine';
  bikeHarmonic.frequency.value = 164;
  const bikeFilter = ctx.createBiquadFilter();
  bikeFilter.type = 'bandpass';
  bikeFilter.frequency.value = 240;
  bikeFilter.Q.value = 2.6;
  const bikeGain = ctx.createGain();
  bikeGain.gain.value = 0.0;
  bikeOsc.connect(bikeFilter);
  bikeHarmonic.connect(bikeFilter);
  bikeFilter.connect(bikeGain);
  bikeGain.connect(tronGain);
  bikeOsc.start();
  bikeHarmonic.start();

  return {
    ctx,
    masterGain,
    natureGain,
    tronGain,
    roverOsc,
    roverFilter,
    roverGain,
    bikeOsc,
    bikeHarmonic,
    bikeFilter,
    bikeGain,
    waterGain,
    fireGain,
    tronBassOsc,
    tronArpOsc,
    tronArpGain,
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

function playImpact(graph: AudioGraph, theme: 'nature' | 'tron', intensity: number) {
  const { ctx, masterGain } = graph;
  const now = ctx.currentTime;
  const duration = theme === 'nature' ? 0.18 : 0.22;

  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = theme === 'nature' ? 'sine' : 'triangle';
  filter.type = 'lowpass';
  filter.frequency.value = theme === 'nature' ? 280 : 680;
  filter.Q.value = theme === 'nature' ? 1.2 : 4.2;

  osc.frequency.setValueAtTime(theme === 'nature' ? 140 : 240, now);
  osc.frequency.exponentialRampToValueAtTime(theme === 'nature' ? 40 : 65, now + duration);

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

function playJump(graph: AudioGraph, theme: 'nature' | 'tron') {
  const { ctx, masterGain } = graph;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = theme === 'nature' ? 'sine' : 'triangle';
  osc.frequency.setValueAtTime(theme === 'nature' ? 150 : 220, now);
  osc.frequency.exponentialRampToValueAtTime(theme === 'nature' ? 360 : 620, now + 0.18);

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

function playBoostPad(graph: AudioGraph, theme: 'nature' | 'tron') {
  const { ctx, masterGain } = graph;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = theme === 'nature' ? 'triangle' : 'sawtooth';
  osc.frequency.setValueAtTime(theme === 'nature' ? 280 : 320, now);
  osc.frequency.exponentialRampToValueAtTime(theme === 'nature' ? 680 : 980, now + 0.28);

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
  const theme = useThemeStore((state) => state.theme);
  const isTransitioning = useThemeStore((state) => state.isTransitioning);

  const graphRef = useRef<AudioGraph | null>(null);
  const prevPanelRef = useRef<string | null>(null);
  const prevCollisionIdRef = useRef<number>(0);
  const prevJumpRef = useRef<number>(worldLiveState.jumpCounter);
  const prevSplashRef = useRef<number>(worldLiveState.waterEntryCounter);
  const prevBoostPadRef = useRef<number>(worldLiveState.boostPadCounter);
  const prevCollectRef = useRef<number>(worldLiveState.collectCounter);
  const prevCheckpointRef = useRef<number>(worldLiveState.checkpointCounter);

  // Initialize & smoothly crossfade theme buses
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
    g.natureGain.gain.setTargetAtTime(theme === 'nature' ? 1 : 0, g.ctx.currentTime, 0.35);
    g.tronGain.gain.setTargetAtTime(theme === 'tron' ? 1 : 0, g.ctx.currentTime, 0.35);
  }, [soundEnabled, theme]);

  // Physics-linked engine modulation + jump SFX (~16 Hz, zero React re-renders)
  useEffect(() => {
    if (!soundEnabled) return;

    const timer = window.setInterval(() => {
      const g = graphRef.current;
      if (!g || g.ctx.state !== 'running') return;

      const now = g.ctx.currentTime;
      const speedNorm = Math.min(1, worldLiveState.speed / 31);
      const boostBump = worldLiveState.boosting ? 0.22 : 0;

      // Rover warm engine pitch & filter
      g.roverOsc.frequency.setTargetAtTime(44 + speedNorm * 85 + boostBump * 35, now, 0.08);
      g.roverFilter.frequency.setTargetAtTime(110 + speedNorm * 280 + boostBump * 120, now, 0.08);
      g.roverGain.gain.setTargetAtTime(0.035 + speedNorm * 0.11, now, 0.08);

      // Tron light-cycle turbine glide
      const bikeBase = 76 + speedNorm * 190 + boostBump * 90;
      g.bikeOsc.frequency.setTargetAtTime(bikeBase, now, 0.07);
      g.bikeHarmonic.frequency.setTargetAtTime(bikeBase * 2, now, 0.07);
      g.bikeFilter.frequency.setTargetAtTime(220 + speedNorm * 720 + boostBump * 240, now, 0.07);
      g.bikeGain.gain.setTargetAtTime(0.02 + speedNorm * 0.095, now, 0.07);

      // Proximity environmental audio (waterfall/lake + campfire) in Nature mode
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

      // Jump whoosh detection
      if (worldLiveState.jumpCounter !== prevJumpRef.current) {
        prevJumpRef.current = worldLiveState.jumpCounter;
        playJump(g, useThemeStore.getState().theme);
      }

      // Water splash burst on entry
      if (worldLiveState.waterEntryCounter !== prevSplashRef.current) {
        prevSplashRef.current = worldLiveState.waterEntryCounter;
        playSplash(g, Math.min(1, worldLiveState.waterEntrySpeed / 16));
      }

      // Boost pad chime/whoosh
      if (worldLiveState.boostPadCounter !== prevBoostPadRef.current) {
        prevBoostPadRef.current = worldLiveState.boostPadCounter;
        playBoostPad(g, useThemeStore.getState().theme);
      }

      // Collectible sparkle chime
      if (worldLiveState.collectCounter !== prevCollectRef.current) {
        prevCollectRef.current = worldLiveState.collectCounter;
        playChime(g, 783.99, 0.28);
      }

      // Race checkpoint chime
      if (worldLiveState.checkpointCounter !== prevCheckpointRef.current) {
        prevCheckpointRef.current = worldLiveState.checkpointCounter;
        playChime(g, 587.33, 0.22);
      }
    }, 60);

    return () => window.clearInterval(timer);
  }, [soundEnabled]);

  // Musical sequencer: Tron synthwave pulse + Nature bird chirps
  useEffect(() => {
    if (!soundEnabled) return;
    let step = 0;

    // Tron 110 BPM eighth-note synth arpeggio & bassline
    const seqTimer = window.setInterval(() => {
      const g = graphRef.current;
      if (!g || g.ctx.state !== 'running') return;
      if (useThemeStore.getState().theme !== 'tron') return;

      const now = g.ctx.currentTime;
      const bassHz = TRON_BASS_SEQ[Math.floor(step / 2) % TRON_BASS_SEQ.length];
      const arpHz = TRON_ARP_SEQ[step % TRON_ARP_SEQ.length];

      g.tronBassOsc.frequency.setTargetAtTime(bassHz, now, 0.03);
      g.tronArpOsc.frequency.setTargetAtTime(arpHz, now, 0.015);
      g.tronArpGain.gain.cancelScheduledValues(now);
      g.tronArpGain.gain.setValueAtTime(0.0001, now);
      g.tronArpGain.gain.exponentialRampToValueAtTime(0.065, now + 0.025);
      g.tronArpGain.gain.exponentialRampToValueAtTime(0.002, now + 0.24);

      step += 1;
    }, 270);

    // Gentle periodic bird chirps in Nature mode
    const birdTimer = window.setInterval(() => {
      const g = graphRef.current;
      if (!g || g.ctx.state !== 'running') return;
      if (useThemeStore.getState().theme !== 'nature') return;
      if (Math.random() > 0.35) {
        playBirdChirp(g);
      }
    }, 3400);

    return () => {
      window.clearInterval(seqTimer);
      window.clearInterval(birdTimer);
    };
  }, [soundEnabled]);

  // Subtle transition chime when theme wipe starts
  useEffect(() => {
    if (!soundEnabled || !isTransitioning || !graphRef.current) return;
    playChime(graphRef.current, theme === 'nature' ? 280 : 440, 0.35);
  }, [isTransitioning, soundEnabled, theme]);

  // Subtle chime when opening a portfolio zone panel
  useEffect(() => {
    if (openPanel && openPanel !== prevPanelRef.current && soundEnabled && graphRef.current) {
      playChime(graphRef.current, theme === 'nature' ? 523.25 : 659.25, 0.22);
    }
    prevPanelRef.current = openPanel;
  }, [openPanel, soundEnabled, theme]);

  // Theme-matched impact thud/bump on obstacle collisions
  useEffect(() => {
    if (!lastCollision || lastCollision.id === prevCollisionIdRef.current) return;
    prevCollisionIdRef.current = lastCollision.id;
    if (!soundEnabled || !graphRef.current) return;
    playImpact(graphRef.current, theme, lastCollision.intensity);
  }, [lastCollision, soundEnabled, theme]);

  // Mute audio when tab is hidden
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

  // Clean up AudioContext on unmount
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
