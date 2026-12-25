# Tamojit Das — Interactive Nature vs Tron Portfolio

Developer portfolio built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS 4**, **Three.js / React Three Fiber**, **Rapier physics**, **Zustand**, and **Framer Motion**.

## Experiences

- **`/` — Classic Portfolio:** Recruiter-focused portfolio powered by `src/data/portfolio.json`, featuring live **Nature / Tron** theming with an 800 ms circular wipe transition and `localStorage` persistence.
- **`/world` — Interactive 3D World:** Drive a **Rover** (Nature forest world) or **Hover Bike** (Tron neon grid) across 6 interactive portfolio zones (**About**, **Experience**, **Projects**, **Skills**, **Education & Certs**, **Contact**), complete with solid Rapier obstacle collisions, mobile haptics, mini-radar, touch controls, and procedural Web Audio ambience.

## Controls (`/world`)

| Input | Action |
| :--- | :--- |
| `W / A / S / D` or `Arrow Keys` | Drive & steer |
| `Space` | Brake |
| `E` | Open active portfolio zone panel |
| `Esc` | Close open panel |
| `T` | Switch between Nature and Tron (preserves player position, heading, camera & open panel) |
| Top-right Audio Button | Toggle procedural ambient audio & impact SFX |

## Scripts

```bash
npm install      # Install dependencies
npm run dev      # Start dev server
npm run lint     # Run ESLint
npx tsc --noEmit # Type-check
npm test         # Run Vitest unit & component tests
npm run build    # Production build
```

## Architecture Notes

- Single source of truth for content: `src/data/portfolio.json` (typed in `src/types/portfolio.ts`).
- `ClassicChrome.tsx` mounts Lenis smooth scrolling and the ambient background canvas only on `/`, keeping `/world` on a single dedicated WebGL `<Canvas>`.
- Theme state lives in `src/stores/useThemeStore.ts`; discrete world UI state lives in `src/stores/useWorldStore.ts` while high-frequency 3D transforms stay in mutable refs inside `useFrame`.
- Strict HTTP security headers and Content Security Policy are configured in `next.config.ts`.
