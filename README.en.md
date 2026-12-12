[Türkçe](README.md) / **English**

# Elemental Sandbox

[![Live demo · Vercel](https://img.shields.io/badge/Live%20demo-Vercel-171717?style=for-the-badge&logo=vercel&logoColor=white)](https://elemental-sandbox-three.vercel.app) · [Project portfolio ↗](https://egemen-portfoy.vercel.app/en/)

Every push to `main` deploys automatically to the existing live demo on Vercel.

A browser-based particle physics lab built with TypeScript. Draw with 14 elements and watch sand settle, lava cool, and electricity travel through a circuit.

![The Volcano scene in Elemental Sandbox](docs/screenshots/yanardag.png)

## Why we built it

We wanted to show how simple rules between neighboring cells can produce flow, heat diffusion, and chain reactions. The project also demonstrates how to update **82,944 cells** while keeping memory allocation out of the core simulation loop.

## What you can do

- Draw with sand, water, stone, wood, fire, lava, gunpowder, acid, ice, steam, smoke, metal, electricity, and plants.
- Watch lava and water form stone and steam. Fire ignites gunpowder, and a blast can move particles and ignite more powder. Acid corrodes stone, metal, and wood. Water and metal conduct electricity, and plants grow when watered.
- Change the brush size, erase cells, pause the simulation, or advance one frame at a time.
- Switch to the thermal view to inspect heat diffusion. The interface displays live FPS and the occupied cell count.
- Export a JSON snapshot of the simulation or a 384 × 216 PNG of the current view.

## Built-in scenes

| Scene | Experiment |
| --- | --- |
| **Volcano** | Watch lava flow and cool. Draw water in the crater to create stone and steam. |
| **Dam** | Open a gap in the wooden barrier and watch water reach the plants. |
| **Electrical Circuit** | Apply electricity to the metal line and follow the charge through metal and water. |

| Thermal view | Dam | Electrical circuit |
| --- | --- | --- |
| ![Temperature map of the volcano](docs/screenshots/termal.png) | ![Dam scene with water and a wooden barrier](docs/screenshots/baraj.png) | ![Circuit scene with metal and water paths](docs/screenshots/elektrik-devresi.png) |

## Run locally

Use Node.js 20.19+ or 22.12+ with npm.

~~~sh
git clone https://github.com/egemenulutas123-wq/elemental-sandbox.git
cd elemental-sandbox
npm ci
npm run dev
~~~

Open the URL printed by Vite. Run `npm run build` to type-check and build the project, and `npm run preview` to serve the production build locally.

| Shortcut | Action |
| --- | --- |
| `Space` | Pause or resume |
| `.` | Pause and advance one frame |
| `T` | Toggle thermal view |

## How the engine works

1. Material IDs, lifetime, charge, and color variation use `Uint8Array` buffers. Temperature and pressure use `Float32Array`. Visit stamps keep moved particles from being updated twice in one step.
2. Heat diffuses from four neighbors into a second buffer. Pressure advances as a damped wave. Charge spreads in a separate pass.
3. The engine scans from bottom to top and alternates the horizontal direction. Density governs swapping, liquids spread sideways, and gases rise.
4. Canvas 2D displays a reusable `ImageData` buffer. Both views use precomputed color tables.

## Implementation notes

- Water could move away before an adjacent lava cell was processed. The contact rule now works from either side.
- The sample circuit’s signal used to fade before reaching the water branch. The initial pulse and per-cell loss were adjusted.
- Dependency versions are recorded in `package-lock.json` so the build can be reproduced with `npm ci`.

Chrome measured **60 FPS** during the browser check. A separate Node.js benchmark with all 82,944 cells filled with sand or water averaged **10.28 ms per physics step** over 600 steps. Performance varies with hardware, browser, and scene. Type checking, the Vite build, the main interactions, and JSON/PNG downloads were verified.

## Repository layout

~~~text
src/
├── engine.ts       # Physics, materials, and state buffers
├── renderer.ts     # Canvas rendering and thermal palette
├── scenes.ts       # Three built-in scenes
├── main.ts         # UI, brush controls, frame loop, and export
└── style.css       # Layout and visual styles
docs/screenshots/   # Application screenshots
index.html          # Browser entry point
vite.config.ts      # Vite configuration
~~~
