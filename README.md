# Yuvaraju Bondada, portfolio

A portfolio that builds itself while you watch. A crew of cursors measures the page, draws a selection box around each layer and fills it in. Live at [astroyuvinut.github.io](https://astroyuvinut.github.io/).

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes the production site to `dist/`.

## How it works

| Path | Role |
| --- | --- |
| `src/data/site.js` | All projects, links and history. Edit content here |
| `src/crew/engine.js` | The cursors: measuring, boxes, typing, skip and replay |
| `src/components/` | One file per section |
| `src/world/` | The climb from sea level to the Sun: sky, sea, clouds, Earth, the MiniLLM block city and Akasha's satellites |
| `src/world/lock.js` | The padlock from Superposed's first reel, exported from Blender, shattering and rebuilding on scroll |
| `src/world/name.js` | The name as floating 3D letters, raised from the sea by the cursors while the page loads |
| `src/world/dial.js` | Time of day on the first screen, set by dragging the sun |
| `src/sound/sound.js` | Sea, wind and space generated live, plus recorded effects |
| `src/data/signature.json` | The signature as pen strokes, used by the scroll-drawn section |
| `public/offline.html`, `public/sw.js` | The playable page shown without internet, and the worker that saves it |
| `src/data/passes.js` | Live space station passes, from CelesTrak orbit data |
| `.github/workflows/orbit.yml` | Refreshes the saved orbit data every day, used when the live source is unavailable |

Mark a section with `data-build` and its layers with `data-l="type"`, `box`, `image` or `sign`, and the crew will build it when it scrolls into view. Visitors who prefer reduced motion get the finished page straight away.

## Built with

React, Vite, GSAP, Motion, Lenis, Three.js with custom shaders, and satellite.js. Earth imagery is NASA's Blue Marble and Black Marble. Sound effects are CC0, by [Kenney](https://kenney.nl) and [rubberduck](https://opengameart.org/users/rubberduck).
