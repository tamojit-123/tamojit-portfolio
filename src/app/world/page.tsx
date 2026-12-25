'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { FaArrowLeft, FaCube } from 'react-icons/fa';
import ThemeToggle from '@/components/theme/ThemeToggle';
import WorldHUD from '@/components/world/WorldHUD';
import WorldErrorBoundary from '@/components/world/WorldErrorBoundary';
import type { PlayerReadout } from '@/components/world/PlayerController';

const WorldCanvas = dynamic(() => import('@/components/world/WorldCanvas'), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 flex items-center justify-center bg-[var(--bg)] text-sm text-[var(--text-secondary)]">
      Loading 3D world...
    </div>
  ),
});

function detectWebGL(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

export default function WorldPage() {
  const [webglSupported, setWebglSupported] = useState<boolean | null>(null);
  const [readout, setReadout] = useState<PlayerReadout>({
    x: 0,
    z: 0,
    headingDeg: 0,
    speed: 0,
  });

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      setWebglSupported(detectWebGL());
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  const handleReadout = useCallback((next: PlayerReadout) => {
    setReadout(next);
  }, []);

  if (webglSupported === false) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 py-12">
        <div className="fixed left-4 right-4 top-4 z-20 flex items-center justify-between gap-3 sm:left-6 sm:right-6 sm:top-6">
          <Link href="/" className="btn-cyber-secondary min-h-10 px-4 py-2 text-xs">
            <FaArrowLeft aria-hidden="true" />
            Back to Portfolio
          </Link>
          <ThemeToggle />
        </div>

        <div className="panel max-w-xl p-8 text-center md:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)]">
            <FaCube className="text-2xl text-[var(--accent-cyan)]" aria-hidden="true" />
          </div>
          <h1 className="heading-lg mt-6 font-semibold">
            WebGL <span className="gradient-text">Unavailable</span>
          </h1>
          <p className="mt-4 text-sm leading-7 text-[var(--text-secondary)] md:text-base">
            This browser or device does not support WebGL. You can still explore the complete classic portfolio.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/" className="btn-cyber">
              Return to Classic Portfolio
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[var(--bg)]">
      {webglSupported && (
        <WorldErrorBoundary>
          <WorldCanvas onReadout={handleReadout} />
        </WorldErrorBoundary>
      )}
      <WorldHUD readout={readout} />
    </main>
  );
}
