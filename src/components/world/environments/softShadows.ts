import * as THREE from 'three';

const PATCH_MARKER = '// TAMOJIT_SOFT_PCF_12_PATCH';

const ORIGINAL_5_TAP = `shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;`;

const PATCHED_12_TAP = `${PATCH_MARKER}
				float inner = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 12, phi ) * ( radius * 0.45 ), shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 12, phi ) * ( radius * 0.45 ), shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 12, phi ) * ( radius * 0.45 ), shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 12, phi ) * ( radius * 0.45 ), shadowCoord.z ) )
				);
				float outer = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 12, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 5, 12, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 6, 12, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 7, 12, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 8, 12, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 9, 12, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 10, 12, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 11, 12, phi ) * radius, shadowCoord.z ) )
				);
				// Blend tighter inner contact samples with wider outer penumbra samples
				float coreVis = inner * 0.25;
				float penumbraVis = ( inner + outer ) / 12.0;
				shadow = mix( penumbraVis, coreVis, 0.35 );`;

let patchApplied = false;

/**
 * Upgrades three 0.184's hardware `PCFShadowMap` (`sampler2DShadow`) Vogel-disk
 * filter from 5 taps to a 12-tap dual-ring contact-softened filter.
 *
 * Unlike drei `<SoftShadows>` (which breaks on three 0.182+ because it relies on
 * removed `unpackRGBAToDepth`), this patch stays 100% compatible with
 * `sampler2DShadow` and works across all built-in materials.
 */
export function applySoftPcfShadowPatch(): boolean {
  if (patchApplied) return true;
  const chunk = THREE.ShaderChunk.shadowmap_pars_fragment;
  if (chunk.includes(PATCH_MARKER)) {
    patchApplied = true;
    return true;
  }
  if (!chunk.includes(ORIGINAL_5_TAP)) {
    return false;
  }
  THREE.ShaderChunk.shadowmap_pars_fragment = chunk.replace(ORIGINAL_5_TAP, PATCHED_12_TAP);
  patchApplied = true;
  return true;
}

/** Reverts the 12-tap patch back to three's built-in 5-tap Vogel-disk PCF. */
export function resetSoftPcfShadowPatch(): void {
  if (!patchApplied) return;
  THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(
    PATCHED_12_TAP,
    ORIGINAL_5_TAP
  );
  patchApplied = false;
}
