# Afterlight

A first-person single-player survival game built with Three.js. Greyhaven is a fictional town in Oregon. The city has 16 enterable ground-floor shops surrounded by autumn woodland. An escalating horde can follow you through doors, shattered windows and broken wall sections.

## Play

Open Afterlight.html in a desktop browser with WebGL 2 and hardware acceleration. This standalone build embeds its images, sounds, scripts, styles, fonts and credits. If your browser restricts local HTML, use the web build over HTTP. Use headphones for the directional cues.

Start at Main Street with a V09 Vale pistol. Check the map for the Rook 12 shotgun, NYX 4 automatic carbine, medkits and supplies. Recover any two of four radio fuses. Activate the forest relay to the north and survive 45 seconds within 18 metres. Leaving the area pauses the rescue timer. You can explore as long as you like before calling for rescue. Run progress resets on death or when you return to the main menu.

| Input | Action |
|---|---|
| WASD, mouse | Move and look |
| Left / right mouse | Fire / aim |
| Shift / Space | Sprint / jump |
| E | Search, open or activate |
| R / F | Reload / shove |
| 1, 2, 3 or wheel | Switch between recovered guns |
| T / H | Flashlight / use medkit |
| M or hold Tab | District map, live during play |
| Escape or P | Pause and change settings |

The arrow keys can turn the view if pointer lock is unavailable. Doors, glazed storefront panes, planked side-wall sections, parcels, vending machines, dumpsters and barricades can break. Structural walls, vehicles and upper storeys remain intact. The city buildings have decorative upper storeys.

## Build

Use Node 22.12+ or Node 24. Run `npm ci`, then `npm run dev` to serve the project on port 3000. `npm run build` creates the web version in dist. `npm run offline` creates dist/Afterlight.html. Run the offline command after the web build, since Vite clears dist.

The asset and license register is in public/ASSETS.txt. All gameplay is rendered from live geometry and textures. The title illustration appears only in the menu.

## Tests and captures

Use a local Chromium executable at /usr/bin/chromium or set CHROME to its path. With the development server on port 3000, run `npm test` for the two scripted Chromium tests. The first exercises death and reset, hit detection, ammunition, all four destruction types, scavenging and relay activation. The second uses a pathfinding controller to move from spawn through both weapon upgrades, two fuses and a supply cache, then completes the rescue. These tests advance simulation ticks directly and render only selected frames.

Run `npm run capture` with the same server to capture the menu and staged gameplay views in shots. The development-only test interface is stripped from production. Captures use High quality at 1600 × 900.

## Performance

Settings includes an FPS counter and three graphics modes. Adaptive scales rendering resolution to frame time. Performance reduces draw distance, texture filtering, render resolution, shadows and post effects. High prioritizes image quality. Select the preset before starting for its shadow-map resolution.

The rendering budget uses spatial batches with individually removable index ranges, instanced foliage, shared navigation, pooled skinned models, cached terrain shadows and reduced-resolution bloom. Actual speed depends on the GPU.

To repeat the short frame-rate smoke test, build both versions, run `npm run static` and then `npm run bench`. It measures a 14-frame interval after warm-up and verifies firing, pause and resume. The cloud host had no hardware GPU. Chromium with SwiftShader in Performance mode measured about 3.4 FPS in the starting street at a 1280 × 720 viewport, internally 755 × 425. The 60 FPS goal was not met here. Hardware-accelerated performance remains unverified.
