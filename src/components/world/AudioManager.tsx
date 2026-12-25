'use client';

import { useEffect, useRef } from 'react';
import { useThemeStore } from '@/stores/useThemeStore';
import { useWorldStore } from '@/stores/useWorldStore';

interface AudioNodes {
  ctx: AudioContext;
  masterGain: GainNode;
  natureGain: GainNode;
  tronGain: GainNode;
}

function createNoiseBuffer(ctx: AudioContext, seconds = 2): AudioBuffer {
  const length = ctx.sampleRate * seconds;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Pink-ish filtered noise for a gentle breeze texture
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.03 * white) / 1.03;
    data[i] = last * 2.2;
  }
  return buffer;
}

function initAudioGraph(): AudioNodes | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  const ctx = new AudioCtx();
  const masterGain = ctx.createGain();
  masterGain.gain.value = 0.0001;
  masterGain.connect(ctx.destination);

  // Nature bus: soft filtered breeze + warm fifth pad
  const natureGain = ctx.createGain();
  natureGain.gain.value = 0;
  natureGain.connect(masterGain);

  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 3);
  noise.loop = true;

  const breezeFilter = ctx.createBiquadFilter();
  breezeFilter.type = 'lowpass';
  breezeFilter.frequency.value = 420;
  breezeFilter.Q.value = 0.7;

  const breezeGain = ctx.createGain();
  breezeGain.gain.value = 0.28;

  noise.connect(breezeFilter);
  breezeFilter.connect(breezeGain);
  breezeGain.connect(natureGain);
  noise.start();

  const naturePad = ctx.createOscillator();
  naturePad.type = 'sine';
  naturePad.frequency.value = 174.61; // F3 warm harmonic
  const naturePadGain = ctx.createGain();
  naturePadGain.gain.value = 0.04;
  naturePad.connect(naturePadGain);
  naturePadGain.connect(natureGain);
  naturePad.start();

  // Tron bus: low analog synth drone + subtle shimmer
  const tronGain = ctx.createGain();
  tronGain.gain.value = 0;
  tronGain.connect(masterGain);

  const bassOsc = ctx.createOscillator();
  bassOsc.type = 'sawtooth';
  bassOsc.frequency.value = 55; // A1

  const bassFilter = ctx.createBiquadFilter();
  bassFilter.type = 'lowpass';
  bassFilter.frequency.value = 180;
  bassFilter.Q.value = 3.2;

  const bassGain = ctx.createGain();
  bassGain.gain.value = 0.16;

  bassOsc.connect(bassFilter);
  bassFilter.connect(bassGain);
  bassGain.connect(tronGain);
  bassOsc.start();

  const shimmerOsc = ctx.createOscillator();
  shimmerOsc.type = 'triangle';
  shimmerOsc.frequency.value = 220; // A3
  const shimmerGain = ctx.createGain();
  shimmerGain.gain.value = 0.035;
  shimmerOsc.connect(shimmerGain);
  shimmerGain.connect(tronGain);
  shimmerOsc.start();

  return { ctx, masterGain, natureGain, tronGain };
}

function playChime(nodes: AudioNodes, frequency: number, duration = 0.24) {
  const { ctx, masterGain } = nodes;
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

function playImpact(nodes: AudioNodes, theme: 'nature' | 'tron', intensity: number) {
  const { ctx, masterGain } = nodes;
  const now = ctx.currentTime;
  const duration = theme === 'nature' ? 0.16 : 0.2;

  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = theme === 'nature' ? 'sine' : 'triangle';
  filter.type = 'lowpass';
  filter.frequency.value = theme === 'nature' ? 280 : 620;
  filter.Q.value = theme === 'nature' ? 1.2 : 4.5;

  const startFreq = theme === 'nature' ? 135 : 230;
  const endFreq = theme === 'nature' ? 42 : 68;
  osc.frequency.setValueAtTime(startFreq, now);
  osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

  const peak = Math.min(0.45, 0.14 + intensity * 0.3);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peak, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  osc.start(now);
  osc.stop(now + duration + 0.03);
}

export default function AudioManager() {
  const soundEnabled = useWorldStore((state) => state.soundEnabled);
  const openPanel = useWorldStore((state) => state.openPanel);
  const lastCollision = useWorldStore((state) => state.lastCollision);
  const theme = useThemeStore((state) => state.theme);
  const isTransitioning = useThemeStore((state) => state.isTransitioning);

  const nodesRef = useRef<AudioNodes | null>(null);
  const prevPanelRef = useRef<string | null>(null);
  const prevCollisionIdRef = useRef<number>(0);

  // Initialize & smoothly fade master volume on toggle
  useEffect(() => {
    if (!soundEnabled) {
      const nodes = nodesRef.current;
      if (nodes) {
        nodes.masterGain.gain.setTargetAtTime(0.0001, nodes.ctx.currentTime, 0.15);
      }
      return;
    }

    if (!nodesRef.current) {
      nodesRef.current = initAudioGraph();
    }

    const nodes = nodesRef.current;
    if (!nodes) return;

    if (nodes.ctx.state === 'suspended') {
      void nodes.ctx.resume();
    }

    nodes.masterGain.gain.setTargetAtTime(0.55, nodes.ctx.currentTime, 0.25);
    nodes.natureGain.gain.setTargetAtTime(theme === 'nature' ? 1 : 0, nodes.ctx.currentTime, 0.25);
    nodes.tronGain.gain.setTargetAtTime(theme === 'tron' ? 1 : 0, nodes.ctx.currentTime, 0.25);
  }, [soundEnabled, theme]);

  // Subtle transition chime when theme wipe starts
  useEffect(() => {
    if (!soundEnabled || !isTransitioning || !nodesRef.current) return;
    playChime(nodesRef.current, theme === 'nature' ? 280 : 440, 0.35);
  }, [isTransitioning, soundEnabled, theme]);

  // Subtle chime when opening a portfolio zone panel
  useEffect(() => {
    if (openPanel && openPanel !== prevPanelRef.current && soundEnabled && nodesRef.current) {
      playChime(nodesRef.current, theme === 'nature' ? 523.25 : 659.25, 0.22);
    }
    prevPanelRef.current = openPanel;
  }, [openPanel, soundEnabled, theme]);

  // Theme-matched impact thud/bump on obstacle collisions
  useEffect(() => {
    if (!lastCollision || lastCollision.id === prevCollisionIdRef.current) return;
    prevCollisionIdRef.current = lastCollision.id;
    if (!soundEnabled || !nodesRef.current) return;
    playImpact(nodesRef.current, theme, lastCollision.intensity);
  }, [lastCollision, soundEnabled, theme]);

  // Pause audio when tab is hidden
  useEffect(() => {
    const onVisibility = () => {
      const nodes = nodesRef.current;
      if (!nodes) return;
      if (document.visibilityState === 'hidden') {
        nodes.masterGain.gain.setTargetAtTime(0.0001, nodes.ctx.currentTime, 0.08);
      } else if (useWorldStore.getState().soundEnabled) {
        nodes.masterGain.gain.setTargetAtTime(0.55, nodes.ctx.currentTime, 0.2);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Clean up AudioContext on unmount
  useEffect(() => {
    return () => {
      if (nodesRef.current) {
        void nodesRef.current.ctx.close();
        nodesRef.current = null;
      }
    };
  }, []);

  return null;
}
