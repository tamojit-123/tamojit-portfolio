# Tamojit Das — Interactive Nature vs Tron Portfolio

Developer portfolio built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS 4**, **Three.js / React Three Fiber**, **Rapier physics**, **postprocessing**, **Zustand**, and **Framer Motion**.

## Experiences

- **`/` — Classic Portfolio:** Recruiter-focused portfolio powered by `src/data/portfolio.json`, featuring live **Nature / Tron** theming with an 800 ms circular wipe transition and `localStorage` persistence.
- **`/world` — Interactive 3D Open World (300×300):**
  - **Nature (`The Forgotten Valley`):** Rolling heightfield terrain, winding roads, 28-peak snow-capped mountain range, **Kenney Nature Kit (CC0)** instanced forest & rocks, swaying grass/wildflowers, alpine lake/river/waterfall/wooden bridge, village cottages with chimney smoke, cabin & campsite with flickering fire, spinning windmill, birds/butterflies/fireflies, water splash physics, `Day / Dusk / Night / Auto` cycle, and proximity environmental audio.
  - **Tron (`The Neon Megacity`):** Animated GLSL grid shader, stepped high-rise skyscrapers with data streams, selective Bloom post-processing, elevated skyway rings, sculpted futuristic `TronCruiser` hypercars (elevated & patrolling with kinematic collisions), two driveable flyover bridges, holographic billboards, patrolling recon drones, and knockable energy cubes/bollards.
  - **Gameplay & Mini-Games:** Drive a sculpted **Rover** (Nature) or *Tron: Legacy* **Light-Cycle** (Tron) across 6 portfolio destinations (auto-open popups on entry, auto-close on exit), fast travel via mini-radar or panel, 12 collectibles, 6-gate sequential time-trial races per theme, 6 persistent achievements (`X/6` trophy overlay), knockable `TAMOJIT` monoliths, a 10-pin **bowling lane**, and a **jump-ramp distance tracker** — all persisted locally in `localStorage`.

## Controls (`/world`)

| Input | Action |
| :--- | :--- |
| `W / A / S / D` or `Arrow Keys` | Drive, brake/reverse & steer |
| `Shift` | Boost speed |
| `Space` | Jump |
| Mouse / Touch Drag | Orbit third-person camera (auto-recenters while driving) |
| `Esc` | Close open portfolio or achievements dialog |
| `T` | Switch between Nature and Tron (preserves player position, velocity, camera & open panel) |
| Top-right Buttons | Toggle audio, Day/Night phase (Nature), Achievements, Bowling Pin Reset & Theme |

## Scripts

```bash
npm install      # Install dependencies
npm run dev      # Start dev server
npm run lint     # Run ESLint
npx tsc --noEmit # Type-check
npm test         # Run Vitest unit & component tests
npm run build    # Production build
```

## Architecture & Credits

- Single source of truth for portfolio content: `src/data/portfolio.json` (typed in `src/types/portfolio.ts`).
- `ClassicChrome.tsx` mounts Lenis smooth scrolling and the ambient background canvas only on `/`, keeping `/world` on a single dedicated WebGL `<Canvas>` with adaptive DPR (`PerformanceMonitor`) and WebGL context-loss recovery.
- Theme state lives in `src/stores/useThemeStore.ts`, discrete world state in `src/stores/useWorldStore.ts`, persistent progress/mini-games/achievements in `src/stores/useGameStore.ts`, and high-frequency physics telemetry in `src/components/world/worldLiveState.ts`.
- Strict HTTP security headers and Content Security Policy are configured in `next.config.ts` (`'wasm-unsafe-eval'`, `worker-src 'self' blob:`). All 3D models are stored locally under `public/models/nature/`.
- **3D Assets:** Nature Kit models by [Kenney](https://kenney.nl/assets/nature-kit) (**CC0 1.0** public domain).
