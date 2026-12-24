# MASTER PROJECT PROMPT
# Interactive 3D Portfolio – Nature vs Tron

## Role

Act as a senior creative frontend engineer, 3D web developer and technical architect specialising in:

- Next.js and React 19
- TypeScript
- Three.js
- React Three Fiber
- React Three Drei
- Rapier physics
- GLSL shaders
- Framer Motion
- Interactive game-like web experiences
- WebGL optimisation and responsive design

## Project objective

Transform my existing portfolio into a premium interactive 3D portfolio with two completely switchable environments:

1. NATURE MODE – an explorable low-poly open world.
2. TRON MODE – a futuristic neon cyber-grid world.

The experience should feel like a small, polished exploration game combined with a professional developer portfolio.

## Existing architecture

Preserve the existing project and inspect it before making changes.

- Next.js App Router
- React 19
- TypeScript
- Tailwind CSS
- Three.js
- React Three Fiber
- React Three Drei
- React Three Postprocessing
- Framer Motion
- Lottie animations
- Lenis smooth scrolling

Portfolio data is maintained in `src/data/portfolio.json`.

Reuse existing components and data wherever possible.

## CORE REQUIREMENT: LIVE THEME SWITCHING

Theme switching is a mandatory feature.

The user must be able to switch between Nature and Tron at any point.

Implement a central theme store using Zustand.

Theme values:

- nature
- tron

Provide:

1. A visible Nature / Tron toggle in the main website header.
2. A theme switcher in the 3D world's HUD.
3. Keyboard shortcut T.
4. Touch-friendly mobile theme toggle.
5. Persistent theme preference using localStorage.
6. Smooth circular transition animation.
7. No page reload when changing themes.

### What must change during switching?

| Feature | Nature | Tron |
|---|---|---|
| Environment | Forest world | Neon cyber world |
| Vehicle | Rover | Hover bike |
| Ground | Grass and terrain | Neon grid |
| Lighting | Warm sunlight | Cyan/orange neon |
| Fog | Atmospheric | Futuristic |
| Structures | Cabins and trees | Towers and portals |
| UI | Natural glass/wood | Holographic panels |
| Sound | Nature ambience | Sci-fi ambience |
| Particles | Leaves and fireflies | Energy particles |

### State preservation

Switching themes must NEVER reset the player's:

- World position
- Rotation/direction
- Current zone
- Open portfolio panel
- Navigation progress

The transition should:

1. Temporarily prevent movement during the transition.
2. Start a circular wipe from the player's position.
3. Change environment materials, lighting and vehicle appearance.
4. Restore movement.
5. Keep the existing camera position and portfolio interaction state.

Target transition duration: 800 ms.

The same theme preference must be respected in the classic portfolio and 3D world.

## Website structure

Maintain two experiences:

- `/` – classic professional portfolio.
- `/world` – explorable interactive 3D portfolio.

Both must use the same portfolio JSON data.

Provide easy navigation between the two.

Always allow visitors to return to the classic website.

## Design quality

The result should look like a professionally designed interactive game, not a collection of primitive Three.js shapes.

Use:

- Cinematic lighting
- Environmental depth
- Atmospheric fog
- High-quality shadows
- Smooth camera movement
- Subtle particle systems
- Interactive objects
- Animated UI transitions
- Carefully designed typography
- High-quality sound design

Use procedural geometry where practical and external assets where they genuinely improve quality.

## Engineering requirements

- Preserve existing functionality.
- Preserve SEO and accessibility.
- Avoid unnecessary dependencies.
- Keep strict TypeScript.
- Maintain the existing Content Security Policy.
- Do not introduce hydration errors.
- Use local assets.
- Use lazy loading for the 3D experience.
- Implement WebGL fallback.
- Respect reduced-motion preferences.
- Support desktop, tablet and mobile.
- Avoid unnecessary React re-renders.
- Do not update React state on every animation frame.
- Use refs and useFrame for high-frequency 3D updates.
- Use instancing for repeated objects.

## Performance

Target:

- 60 FPS on a mid-range laptop.
- 30+ FPS on a mid-range mobile device.
- Lazy-loaded 3D assets.
- Compressed GLB models.
- Adaptive rendering quality.
- Proper geometry and material disposal.
- Pause unnecessary rendering when the page is hidden.

## Existing dependencies

Audit existing dependencies before installing anything.

Potential additions:

- @react-three/rapier
- zustand
- howler
- leva (development only)
- r3f-perf (development only)

Do not install duplicate packages or blindly upgrade Three.js.

## Development protocol

Work in five phases.

Before every phase:

1. Inspect the existing implementation.
2. Present the implementation plan.
3. Identify affected files.
4. Identify dependencies.
5. Wait for my approval.

After every phase:

1. Run lint.
2. Run TypeScript checks.
3. Run tests.
4. Run production build.
5. Inspect the actual website in the browser.
6. Report completed work and known issues.
7. Wait for my approval before continuing.

Do not silently skip failed checks.

Never implement multiple phases without my approval.

The final result must be visually impressive, performant, interactive and recruiter-friendly.