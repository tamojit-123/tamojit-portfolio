'use client';

import { EffectComposer, Bloom } from '@react-three/postprocessing';

interface TronPostFXProps {
  enabled: boolean;
}

/**
 * Selective Bloom post-processing active only in Tron mode (and disabled
 * automatically when PerformanceMonitor scales down on weaker GPUs).
 * Only materials with `toneMapped={false}` / emissiveIntensity > 1.05 bloom.
 */
export default function TronPostFX({ enabled }: TronPostFXProps) {
  if (!enabled) return null;

  return (
    <EffectComposer multisampling={0}>
      <Bloom
        mipmapBlur
        luminanceThreshold={1.05}
        luminanceSmoothing={0.22}
        intensity={0.48}
        radius={0.62}
      />
    </EffectComposer>
  );
}
