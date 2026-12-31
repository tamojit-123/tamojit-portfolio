import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  applySoftPcfShadowPatch,
  resetSoftPcfShadowPatch,
} from '@/components/world/environments/softShadows';

describe('softShadows (three 0.184 compatibility)', () => {
  afterEach(() => {
    resetSoftPcfShadowPatch();
  });

  it('patches and cleanly restores THREE.ShaderChunk.shadowmap_pars_fragment without unpackRGBAToDepth', () => {
    const original = THREE.ShaderChunk.shadowmap_pars_fragment;
    expect(applySoftPcfShadowPatch()).toBe(true);
    expect(THREE.ShaderChunk.shadowmap_pars_fragment).toContain('TAMOJIT_SOFT_PCF_12_PATCH');
    expect(THREE.ShaderChunk.shadowmap_pars_fragment).not.toContain('unpackRGBAToDepth');

    // Idempotent second call
    expect(applySoftPcfShadowPatch()).toBe(true);

    resetSoftPcfShadowPatch();
    expect(THREE.ShaderChunk.shadowmap_pars_fragment).toBe(original);
  });
});
