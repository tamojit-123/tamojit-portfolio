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
    const material = rawMat ? rawMat.clone() : new THREE.MeshStandardMaterial({ color: '#7a8a74' });

    if (material instanceof THREE.MeshStandardMaterial) {
      material.roughness = Math.max(0.65, material.roughness);
      material.metalness = Math.min(0.08, material.metalness);
    }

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
