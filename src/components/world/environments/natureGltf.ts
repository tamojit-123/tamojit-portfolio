import * as THREE from 'three';

export const NATURE_MODEL_PATHS = {
  treePine: '/models/nature/tree_pineDefaultA.glb',
  treePineTall: '/models/nature/tree_pineTallA.glb',
  treeOak: '/models/nature/tree_oak.glb',
  treeDefault: '/models/nature/tree_default.glb',
  treePlateau: '/models/nature/tree_plateau.glb',
  rockLarge: '/models/nature/rock_largeA.glb',
  rockSmall: '/models/nature/rock_smallA.glb',
  logStack: '/models/nature/log_stack.glb',
  stumpRound: '/models/nature/stump_round.glb',
  tentOpen: '/models/nature/tent_detailedOpen.glb',
  campfire: '/models/nature/campfire_stones.glb',
  flowerYellow: '/models/nature/flower_yellowA.glb',
  grassLarge: '/models/nature/grass_large.glb',
  mushroomRed: '/models/nature/mushroom_redGroup.glb',
  bridgeWood: '/models/nature/bridge_wood.glb',
} as const;

export interface InstancedMeshPart {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
}

/**
 * Rich, natural palette overrides for Kenney's Nature Kit GLBs,
 * whose raw exported colors skew overly cyan/pastel under neutral lighting.
 */
const MATERIAL_COLOR_OVERRIDES: Record<string, string> = {
  leafsGreen: '#2d7a2f',
  leafsDark: '#1b5e2e',
  grass: '#3b8c32',
  woodBark: '#6b4226',
  woodBarkDark: '#4f301b',
  wood: '#8b5a2b',
  woodInner: '#c89b6e',
  dirt: '#7c6552',
  stone: '#7d8580',
  colorRed: '#c83e3b',
  colorYellow: '#f5b727',
};

export function applyNaturalPalette(material: THREE.Material): void {
  if (!(material instanceof THREE.MeshStandardMaterial)) return;
  const override = MATERIAL_COLOR_OVERRIDES[material.name];
  if (override) {
    material.color.set(override);
  }
  material.roughness = Math.max(0.72, material.roughness);
  material.metalness = 0.0;
  material.envMapIntensity = 0.55;
}

/**
 * Extracts all mesh geometry + material pairs from a loaded GLTF scene,
 * baking each mesh's local matrix relative to the scene root into a cloned
 * geometry so every part aligns accurately inside an InstancedMesh group.
 */
export function extractGltfParts(scene: THREE.Object3D): InstancedMeshPart[] {
  scene.updateMatrixWorld(true);
  const parts: InstancedMeshPart[] = [];

  scene.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (!(obj.geometry instanceof THREE.BufferGeometry)) return;

    const geometry = obj.geometry.clone();
    geometry.applyMatrix4(obj.matrixWorld);

    const rawMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    const material = rawMat ? rawMat.clone() : new THREE.MeshStandardMaterial({ color: '#3b8c32' });
    applyNaturalPalette(material);

    parts.push({ geometry, material });
  });

  return parts;
}

export function disposeGltfParts(parts: InstancedMeshPart[]): void {
  for (const part of parts) {
    part.geometry.dispose();
    part.material.dispose();
  }
}
