# Nature world: visual upgrade

Save as `docs/VISUALS.md`. Ask the agent: "Read AGENTS.md and docs/VISUALS.md. Plan step 0 only and wait for my approval."

## Context

Next.js 16.5.3, React 19.2.4, three 0.184, R3F 9, `@react-three/postprocessing` 3. The world is Nature only; do not bring back the Tron theme. Keep content, zones, panels, fast travel and tests working. No new packages without asking. Keep the Content Security Policy.

## Step 0: fix usability first

- After "Travel", the camera sits behind the building and its roof hides the rover. Spawn the rover on the open side of each zone, facing the landmark, and stop the camera clipping through or behind buildings (raycast and pull in).
- Simplify the HUD: keep zone nav, sound and time of day. Move the counters into one "Progress" button with labels.
- The race timer must start only when the player chooses to race.

## Step 1: one hero scene, "Falls Deck"

Build a showcase area at the waterfall: cracked rock cliff, falls, pool, wooden deck with a railing, lanterns, ferns, vines and two or three large trees. Put the Projects zone beside it. All effects below must look right here before any spread to the rest of the map.

1. **Displacement:** subdivided cliff meshes with a generated height map so flat faces become cracked rock. Recompute normals, keep colliders simple.
2. **Fractal trees:** recursive branching (depth 4 to 5, seeded). Generate 3 variants once, merge each geometry and instance them.
3. **Alpha masking:** leaves, ferns and vines on flat cards using `alphaTest` (not blending), double sided, with matching shadow cut-outs and gentle wind.
4. **Procedural textures:** wood grain, bark and moss from noise, baked to textures at load. Moss grows on upward and damp surfaces.
5. **Soft shadows (PCSS):** the railing shades the deck, sharp at contact and softer farther away. **Do not use drei `<SoftShadows>`:** it relies on `unpackRGBAToDepth` and breaks materials on three 0.182+. Write a PCSS shader patch compatible with 0.184, or propose a fallback (PCF or VSM with a soft radius) and show me both.
6. **Ambient occlusion:** use `N8AO` from `@react-three/postprocessing`. It is a substitute for GTAO that fits the current effect composer. Use three's `GTAOPass` only if I ask.
7. **Planar reflection** and 8. **Flow map:** one pool shader that does both. Start from three's `Water2` (`three/examples/jsm/objects/Water2.js`), with a flow map that pushes water away from the falls. Add foam at the edges.
9. **Particles:** instanced mist and spray at the base of the falls, animated in the vertex shader.
10. **Volumetric light:** light shafts through the trees and haze near the falls. Start with cheap additive cones with noise; try `GodRays` only if they look flat.
11. **Emissive and bloom:** lanterns use emissive values above 1 with `toneMapped={false}`, and `Bloom` with `luminanceThreshold={1}` so only they glow. Brighter at dusk and night.

## Step 2: spread carefully

Reuse the cliff, foliage, wood and lantern pieces at the other zones. Add dense instanced grass along the roads, and replace the cone mountains with displaced ones.

## Art direction

Stylised low-poly, warm golden-hour light by default. Limit the palette. Procedural detail should be soft and match the existing Kenney models, not photorealistic.

## Performance

Three quality levels chosen with `PerformanceMonitor`, plus a manual setting:

| Level | Effects on |
|---|---|
| High | All |
| Medium | Half-resolution AO and reflection, cheaper shadows |
| Low (phones) | No AO, reflection, PCSS or light shafts; fewer particles |

Target 60 fps on a mid-range laptop and 30 on a phone. Pause the reflection when the pool is off screen.

## How to work

Add one effect at a time. After each, run lint, typecheck, tests and build, tell me the frame rate change, and give me a screenshot from the same camera position to compare.