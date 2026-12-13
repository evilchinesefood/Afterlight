# Afterlight 1.8 · Arsenal

[Play](https://afterlight-greyhaven.knitcharm4.chatgpt.site/) · [Video and loadout comparisons](https://afterlight-greyhaven.knitcharm4.chatgpt.site/watch.html) · [Map and armory guide](Afterlight-1.8-Arsenal.pdf) · [Offline ZIP](../../releases/1.8/Afterlight-1.8-Arsenal.zip) · [Asset register](../../public/ASSETS.txt)

![Afterlight 1.8](poster.jpg)

### What’s new

Kite 3, Atlas 8 and Lumen 6 join all four modes. Press **U** on foot to view a gun, preview changes and track an uncollected case. Each of the six guns remembers its two mods, finish and grade within the run. The grade III upgrade uses a workbench at Orbit Diner, Haven or Pine Watch. [Controls and costs](../../README.md#18--arsenal)

The armory draws the same original props as the first-person camera. The turntable renders when you change a selection, rotate or zoom. New first-person models load on demand. Paint changes update the existing vertex colors in both graphics tiers. Each set of visible mod indicators takes a single additional draw on the held model.

The city and forest use one case texture atlas. The game culls off-screen cases and shares three instanced draws across the remaining cases, ground shadows and markers. Electric arcs and other trails share a single pool. The Lumen checks for a clear path to each successive infected.

### Real-time frame measurements

The tables read **1.7 → 1.8**. Both versions ran in Chromium with audio enabled at 80%, a 1280 × 720 viewport, a fixed 704 × 396 drawing buffer and the Performance preset. The browser used Mesa llvmpipe on a four-core CPU allocation. This machine had no hardware GPU. **Both versions fell short of 60 FPS**. The small average differences are within the observed variation between runs.

| Scene | FPS | Mean frame, ms | P95, ms |
| --- | ---: | ---: | ---: |
| Main Street | 26.08 → 26.73 | 38.3 → 37.4 | 66.7 → 66.7 |
| Forest | 33.81 → 34.18 | 29.6 → 29.3 | 50.0 → 50.0 |
| 17 infected | 21.53 → 22.18 | 46.4 → 45.1 | 83.3 → 75.0 |

| Scene | Calls per frame | Triangles per frame | Peak JS heap, MiB | Scene setup, ms |
| --- | ---: | ---: | ---: | ---: |
| Main Street | 59.1 → 60.7 | 17005 → 17070 | 110.0 → 111.0 | 90 → 106 |
| Forest | 38.2 → 36.0 | 9030 → 9165 | 107.8 → 109.3 | 77 → 88 |
| 17 infected | 73.4 → 76.0 | 25902 → 25469 | 112.8 → 113.6 | 167 → 137 |

[All 72 route samples](metrics.json) include elapsed times, frame counts, movement, submitted geometry, audio level, texture counts and memory observations. For each route we paired 12 six-second runs per build and alternated order. The second session reversed the initial load order. FPS equals total frames divided by total elapsed time. P95 is the median of the per-run 95th percentiles. Heap numbers cover sampled JavaScript memory, excluding GPU memory. Scene setup starts in an already loaded game. Median play-button-to-first-frame time across two starts per build was 10.17 → 10.63 seconds on the development servers.

The shared horde route uses the same NYX 4 on both builds to keep the workload comparable. Use [Test this device](https://afterlight-greyhaven.knitcharm4.chatgpt.site/?benchmark=1) to measure your own browser.

### New guns in combat

Each test began with 17 infected. We moved sideways, fired, reloaded and fired again. Each gun used grade III, Surge, Anchor and Glacier. We rotated their order over three six-second runs per gun with the same browser, audio and graphics settings as the comparison. The number of infected remaining varies with each shot. [All nine samples](combat.json)

| Gun | FPS | Mean frame, ms | Shots across three runs |
| --- | ---: | ---: | ---: |
| Kite 3 | 22.64 | 44.2 | 81 |
| Atlas 8 | 24.73 | 40.4 | 12 |
| Lumen 6 | 24.83 | 40.3 | 15 |

### Reproduce the comparison

Start the 1.7 release at commit `2628a63` on port 3036 and this release on port 3037. Give each checkout its own dependencies. On a Linux desktop with Chromium, Node and Mesa, run the following from 1.8.

```sh
export MESA=1 RUNS=6
OUT=/tmp/arsenal-a BEFORE=http://127.0.0.1:3036/ GAME_URL=http://127.0.0.1:3037/ node tests/potato.mjs
OUT=/tmp/arsenal-b BEFORE=http://127.0.0.1:3037/ GAME_URL=http://127.0.0.1:3036/ node tests/potato.mjs
node tests/summary.mjs /tmp/arsenal-a /tmp/arsenal-comparison.json /tmp/arsenal-b
RUNS=3 RESULT=/tmp/arsenal-combat.json GAME_URL=http://127.0.0.1:3037/ node tests/arsenal-combat.mjs
```

### Playtests and saves

The loadout test covers 1,728 combinations across six guns, four options per mod slot (including empty), six finishes and three grades. Each combination goes through a purchase, stat check, save, reload and free swap where applicable.

A route search found a walkable path from the starting position to each new case. We tested all three pickups in Blackout, Story, Extraction and Endless. We also loaded checkpoints from versions 1.6 and 1.7. Player inventory, enemy health, story characters, environmental damage and the original gun slots survived the upgrade. The three new cases started unclaimed.

Run `npm run arsenal` against the development server for the gameplay and menu checks. The suite exercises the workbench, swapping mods, ammo conservation, burst timing, blocked lightning, hearing range and saved equipment. `node tests/play-arsenal.mjs` also runs on the production build and standalone HTML with ordinary keyboard and mouse controls.

For the offline check, serve the extracted ZIP on localhost. Set `STANDALONE=1` and point `GAME_URL` at its `Afterlight.html` file. The test disables networking during both play sessions and checks that the only requests are the initial HTML and the reload. This environment’s browser blocks `file:` navigation, so direct double-click launch remains unverified.

### Images and sound

The [six pairs of inspection shots](preview/) use High quality. The player, camera, clock, weather and pose match within each pair. The [showcase](../../media/Afterlight-1.8-Arsenal.mp4) uses a scripted camera and staged encounters in the game. Its fixed 30-frame capture clock keeps the recorded action synchronized with the game’s event audio. Performance data in the closing card comes from the separate real-time runs above.

Use `GAME_URL=http://127.0.0.1:3037/ node tests/arsenal-gallery.mjs` to reproduce the pictures. To capture the video, set `GAME_URL` to the Vite development server and run `npm run reel` with Chromium, FFmpeg and FFprobe installed.
