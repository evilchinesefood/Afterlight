# Afterlight

A first-person single-player survival game built with Three.js. Greyhaven is a fictional town in Oregon. The city has 16 enterable ground-floor shops surrounded by autumn woodland. An escalating horde can follow you through doors, shattered windows and broken wall sections.

## Version 1.1

The V09 Vale, Rook 12 and NYX 4 have custom first-person models, textured gloves and sleeves, material wear and individual draw, idle, recoil, reload and switching animations. The Rook 12 uses a fixed three-motion reload gesture regardless of the number of rounds missing. The game tracks ammunition separately. Flashes, smoke, flying casings and tracers accompany shots. Impacts throw off different particles and fragments depending on the surface.

Each gun has a separate set of shot, reload, empty and casing sounds. The zombie voices draw on 25 edited vocal cues across five families, with directional playback. Footsteps change with terrain and weather, while exertion, damage and low health affect the player mix. City and forest ambience blend as you travel. The asset register lists original sounds, source recordings and licenses.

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

## Performance and capture

Settings include an FPS counter and three graphics modes. Adaptive adjusts render resolution to frame time. Performance reduces draw distance, texture filtering, resolution, shadows and post effects. High prioritizes image quality. Select the preset before starting for its shadow-map resolution.

The renderer batches nearby surfaces, uses instanced foliage and pools skinned models and particles. It caches terrain shadows and runs bloom at reduced resolution. Performance mode also reuses the scene color and depth when the view is stationary. Moving characters, effects and first-person animation continue to render.

The live combat test recorded 214 frames in 11.514 seconds, averaging 18.6 FPS with sound at 80% in Chromium on Mesa llvmpipe. The Performance preset rendered at 704 × 396 in a 1280 × 720 viewport. The machine used software rendering. The 60 FPS target was missed and hardware-accelerated performance remains unverified. See reports/combat.json for the full run, including frame times, renderer, resolution and sound cues.

- Run `npm run combat` with the development server up to measure real-time movement, firing, switching and reloading for 11.5 seconds. The report goes to `/tmp/afterlight-combat.json`. The test checks that all three guns fired and reloaded.
- Run `npm run reel` after the benchmark with FFmpeg installed. This creates `../Afterlight-combat.mp4`. It captures a scripted in-engine sequence on High, stepping the simulation at 60 Hz and saving 30 frames per second. The Web Audio engine replays the logged events in an offline stereo mix for synchronization. The end card shows the independent live combat result. The video playback rate does not measure browser performance.
- Set `GAME_URL` to override the development server URL, including its trailing slash. On a Linux desktop, `MESA=1` launches the benchmark and scene capture in headed Chromium with OpenGL. Check the renderer name in the report to see which device was used.
- For a short production smoke test, build both versions, run `npm run static`, then `npm run bench`. This script opens the standalone file over HTTP on port 4173, checks firing, pause and resume, and measures 14 frames after warm-up.
