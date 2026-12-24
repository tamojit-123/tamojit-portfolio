'use client';

import { useEffect, useState } from 'react';
import { THEME_TRANSITION_MS, useThemeStore } from '@/stores/useThemeStore';

export default function ThemeTransitionOverlay() {
  const isTransitioning = useThemeStore((state) => state.isTransitioning);
  const targetTheme = useThemeStore((state) => state.targetTheme);
  const origin = useThemeStore((state) => state.transitionOrigin);
  const completeThemeSwap = useThemeStore((state) => state.completeThemeSwap);
  const endTransition = useThemeStore((state) => state.endTransition);

  const [phase, setPhase] = useState<'expand' | 'fade'>('expand');

  useEffect(() => {
    if (!isTransitioning || !targetTheme) return;

    const resetId = window.requestAnimationFrame(() => {
      setPhase('expand');
    });

    const swapTimer = window.setTimeout(() => {
      completeThemeSwap();
      setPhase('fade');
    }, THEME_TRANSITION_MS / 2);

    const endTimer = window.setTimeout(() => {
      endTransition();
    }, THEME_TRANSITION_MS);

    return () => {
      window.cancelAnimationFrame(resetId);
      window.clearTimeout(swapTimer);
      window.clearTimeout(endTimer);
    };
  }, [isTransitioning, targetTheme, completeThemeSwap, endTransition]);

  if (!isTransitioning || !targetTheme) {
    return null;
  }

  const wipeBackground =
    targetTheme === 'nature'
      ? 'radial-gradient(circle, #fef3c7 0%, #2f6f4e 42%, #132a1e 100%)'
      : 'radial-gradient(circle, #7cf7ff 0%, #0e1d3f 42%, #050710 100%)';

  return (
    <div
      aria-hidden="true"
      className="theme-wipe-overlay pointer-events-none fixed inset-0 z-[100]"
      data-phase={phase}
      style={
        {
          '--wipe-x': `${origin.x}px`,
          '--wipe-y': `${origin.y}px`,
          '--wipe-bg': wipeBackground,
        } as React.CSSProperties
      }
    />
  );
}
