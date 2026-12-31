'use client';

import { EffectComposer, N8AO } from '@react-three/postprocessing';
import type { QualityLevel } from '@/stores/useWorldStore';

interface WorldPostFXProps {
  quality: QualityLevel;
}

/**
 * Quality-aware post-processing pipeline for the Nature world.
 * - High: full-resolution N8AO ambient occlusion
 * - Medium: half-resolution N8AO ambient occlusion
 * - Low: disabled for mobile performance
 *
 * Effect #11 (selective emissive Bloom with luminanceThreshold={1}) will slot
 * directly into this EffectComposer.
 */
export default function WorldPostFX({ quality }: WorldPostFXProps) {
  if (quality === 'low') {
    return null;
  }

  const isHigh = quality === 'high';

  return (
    <EffectComposer multisampling={isHigh ? 4 : 0}>
      <N8AO
        halfRes={!isHigh}
        aoRadius={1.8}
        distanceFalloff={0.8}
        intensity={isHigh ? 1.35 : 1.2}
        quality={isHigh ? 'medium' : 'performance'}
      />
    </EffectComposer>
  );
}
