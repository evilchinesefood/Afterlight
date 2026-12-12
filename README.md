# Afterlight

A first-person single-player survival game built with Three.js. Greyhaven is a fictional town in Oregon. The city has 20 enterable ground-floor sites surrounded by autumn woodland. An escalating horde can follow you through doors, shattered windows and broken wall sections.

## 1.5 · Dead City

The map spans 348 × 348 metres. The eastern district has a hospital, police station, apartments and supermarket. Approach on the road east from the Main Street intersection. The east–west highway crosses the forest south of the city. M opens the district map. Blue V markers show the two Forest Service pickups. One is just southwest of the start. Press V nearby to enter, drive and reverse with W and S, steer with A and D, brake with Space and press V again to exit. Driving draws infected.

Brutes in orange are slower and can tear down a barricade. A siren can attract others with a cry. Hooded stalkers feint before they sprint. The variants share the other infected's procedural animation and clothing system.

## 1.4 · Survival

Press I to pause the world and inspect the pack. W and S or the arrow keys move between actions. Enter confirms. I returns to play. Q eats a ration immediately. Fullness decreases faster when sprinting. Below 20% stamina recharges slowly, and starvation drains health. Backpack upgrades can be found or crafted and expand the 12-slot satchel to 20 or 30 slots. Medkits and barricade bundles are carried outside the bag.

Scavenge street-level food, medical kits, batteries and components. Each new calendar day refreshes loose supplies away from the player, except backpack upgrades. Green crosses mark Orbit Diner, Haven and Pine Watch. From 17:00 until 06:00, secure a doorway there with B, approach the bunks and press G to spend a ration and wake at 06:45. Sleep requires a quiet area and is unavailable during extraction.

## 1.3 · Nightfall

Greyhaven now starts at 15:30. A full day lasts eight minutes. Lightning precedes thunder, the power grid fails by district, dusk screams herald a larger horde, and stormy nights give way to dawn. Check the clock and weather at the upper right. The flashlight has about 128 seconds of charge. Supply caches recharge it. Face an entrance within 2.55 metres and press B to place or recover boards. Shelter reduces exposure, but noise still draws a crowd. Doors can be breached.

High graphics add shadow-aware volumetric scattering. Wet asphalt uses procedural reflected silhouettes and light streaks. New vegetation, facial detail, animated poses and camera motion are original. Street culling, cached static depth, offscreen animation and foliage filtering reduce redundant rendering. The collision grid now also handles ray queries.

## Version 1.2

Performance mode now keeps the static scene in a slightly wider view while the player stands still. Small turns use the correct pixel and depth from that view. Translation, large rotations, lighting changes and damage to scenery trigger fresh views. Actors, hands, glass and particles are drawn live. The distant infected use simpler meshes chosen by projected size. The original nearby models are retained. Scenery is culled in tighter groups, and fewer details, joints and plants are processed outside the visible area.

Shadow filtering softens the edges of road shadows in Performance mode. High adds directional scattering around the sun. Both presets have less grain and clearer shadows. Adaptive responds to sustained frame times and starts at lower resolution when it detects software rendering. Settings can change graphics modes during play.

Movement now ties stride and head motion to distance travelled, reduces aiming sway and eases the camera on landing. Jumps follow the same arc at different update rates. The controls retain very short taps and briefly queue jumps and reloads. The map updates at 20 Hz while open. The compass moves in a single strip.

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

Use a local Chromium executable at /usr/bin/chromium or set CHROME to its path. With the development server on port 3000, run `npm test` for the two scripted Chromium tests. The first checks jump height at four simulation rates, input buffering, camera reuse, quality switches, death and reset, hit detection, ammunition, all four destruction types, scavenging and relay activation. The second uses a pathfinding controller to move from spawn through both weapon upgrades, two fuses and a supply cache, then completes the rescue. These tests advance simulation ticks directly and render only selected frames.

Run `npm run capture` with the same server to capture the menu and staged gameplay views in shots. The development-only test interface is stripped from production. Captures use High quality at 1600 × 900.

## Version 1.2 performance and capture

Enable the FPS counter in Settings. The following real-time runs used Chromium on Mesa llvmpipe with sound at 80%, a 1280 × 720 viewport and the Performance preset at 704 × 396. The figures are single runs on the same software renderer. The 60 FPS target was missed. Hardware-accelerated performance remains unverified.

| Average FPS | 1.1 | 1.2 | 1.1 / 1.2 frame time at 95th percentile |
|---|---:|---:|---:|
| Combat | 18.6 | 36.5 | 100 / 50 ms |
| City movement | 12.8 | 18.7 | 116.6 / 66.7 ms |
| Forest movement | 22.6 | 26.1 | 66.6 / 50 ms |

The combat test includes brief movement and substantial stationary time. Continuous strafing and turning require full redraws, so the movement tests measure a heavier workload. Timing depends on the host, the current horde and the view. The reports folder contains the original and updated benchmark JSON and the two sets of screenshots.

- Run `npm run report` after the web build to generate dist/compare.html and the standalone interactive comparison in the parent directory. The comparison uses the measured runs saved in reports. Run `npm run compare` against the development server to save fresh screenshots under /tmp/afterlight-review or set SHOTS to another directory.
- Run `npm run motion` with the development server up for two 7-second strafing and turning tests. The report goes to /tmp/afterlight-motion.json.
- Run `npm run combat` with the development server up to measure real-time movement, firing, switching and reloading for 11.5 seconds. The report goes to `/tmp/afterlight-combat.json`. The test checks that all three guns fired and reloaded.
- Run `npm run reel` after the benchmark with FFmpeg installed. This creates `../Afterlight-1.2.mp4`. It captures a scripted in-engine sequence on High, stepping the simulation at 60 Hz and saving 30 frames per second. The Web Audio engine replays the logged events in an offline stereo mix for synchronization. The end card shows the independent live combat result. The video playback rate does not measure browser performance.
- Set `GAME_URL` to override the development server URL, including its trailing slash. On a Linux desktop, `MESA=1` launches the benchmark and scene capture in headed Chromium with OpenGL. Check the renderer name in the report to see which device was used.
- For a short production smoke test, build both versions, run `npm run static`, then `npm run bench`. This script opens the standalone file over HTTP on port 4173, checks firing, pause and resume, and measures 14 frames after warm-up.
