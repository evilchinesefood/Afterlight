# Afterlight 1.7 · Blackout

[Play](https://afterlight-greyhaven.knitcharm4.chatgpt.site/) · [Film and comparison slider](https://afterlight-greyhaven.knitcharm4.chatgpt.site/watch.html) · [Field guide and test report (PDF)](Afterlight-1.7-Blackout.pdf) · [Offline game](https://raw.githubusercontent.com/evilchinesefood/Afterlight/main/releases/1.7/Afterlight.zip) · [Raw data](metrics.json) · [Asset register](../../public/ASSETS.txt)

## The last light in Greyhaven

Power four districts in any order, then defend the last cabinet for 45 seconds. Running a generator makes a block easier to see and unlocks rare equipment there. It can also pull a roaming group off the road toward you. The game starts you with enough fuel to light Main Street. Pin the next fuel can in the radio or look for a supply crate.

[![Blackout at dusk](features/start.jpg)](features/start.jpg)

| [91.3 FM](features/signals.jpg) | [Distress call](features/june.jpg) |
|---|---|
| ![Pick a station or signal](features/signals.jpg) | ![Find June by the blue flare](features/june.jpg) |
| [Relief convoy](features/convoy.jpg) | [Equipment and repair](features/gear.jpg) |
| ![Two relief trucks on the south highway](features/convoy.jpg) | ![Field equipment](features/gear.jpg) |
| [Shelter upgrades](features/shelter.jpg) | [Pine Watch](features/defense.jpg) |
| ![Local shelter panel](features/shelter.jpg) | ![Defend the last generator](features/defense.jpg) |

**E** interacts, **J** opens the radio, **Y** pins a live call and **M** opens the district map. Toggle crouch with **C** or throw a noise lure with **L**. At a shelter, use **J** to build upgrades. Each locker holds 24 items. **Enter** deposits and **R** withdraws. **K** saves the current run. See the [player guide](../../README.md) for the other controls and [more in-game screenshots](features/) for the hospital, police station, shelter, map and gear.

## What ran in real time

**The three scenes missed the 60 FPS target on this computer.** Chromium rendered WebGL on the CPU with Mesa llvmpipe. The host has a four-core CPU allowance and no hardware GPU. The measurements below describe this machine. [Test this device](https://afterlight-greyhaven.knitcharm4.chatgpt.site/?benchmark=1) runs the same three scenarios using your current graphics preset and can export raw timing data.

| Scene | Before FPS | 1.7 FPS | Change | Mean ms | P95 ms | Draws / frame | Triangles / frame |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| City | 24.76 | 26.26 | +6.1% | 40.4 → 38.1 | 83.2 → 66.7 | 56.8 → 59.0 | 17,980 → 17,017 |
| Forest | 33.29 | 31.72 | -4.7% | 30.0 → 31.5 | 66.6 → 66.7 | 35.7 → 38.1 | 9,201 → 9,080 |
| 17 infected | 22.00 | 21.63 | -1.7% | 45.4 → 46.2 | 83.2 → 75.0 | 69.7 → 73.2 | 26,152 → 25,638 |

Read each arrow from [Close Quarters at c0b5df7](https://github.com/evilchinesefood/Afterlight/tree/c0b5df7a0efd247ab56954103a6a0d9bcd4cd6b8) to Blackout. The renderer reported `ANGLE (Mesa, llvmpipe (LLVM 19.1.7 256 bits), OpenGL 4.5)`. The viewport was 1280 × 720, the drawing buffer was 704 × 396 and sound was on at 80% for both builds. Performance keeps this resolution fixed, so a smaller image cannot account for changes.

- The [driver](../../tests/potato.mjs) runs the shared Extraction map at a matched time of day. Both builds have this mode. The route includes continuous strafing and camera turns. The city run starts on Main Street, the forest near Pine Watch and the fight with 17 infected, recurring bursts and live damage.
- We alternated builds for six six-second runs per scene, then reversed the load order and changed the scene order for six more. The table includes all 72 scene runs. Each run started after ten warm-up draws. We checked movement, actor count, shots and WebGL errors.
- FPS is total frames divided by total wall time. The mean frame interval is the reciprocal. P95 is the median of the individual runs’ 95th-percentile intervals. Draw calls and triangle counts are weighted by frame count. This shared CPU host has variable throughput, so a small change in either direction is inconclusive.
- [Raw runs and aggregate data](metrics.json) include scene durations, frame counts, slow frames, memory, movement and shot counts. [Aggregation code](../../tests/summary.mjs) verifies both sides used the same renderer, viewport, graphics, sound and buffer size.

### Startup and memory

| Scene | Reset and first draw in ms | Peak JS heap in MiB | 1.7 textures | 1.7 geometries |
| --- | ---: | ---: | ---: | ---: |
| City | 88.6 → 93.3 | 106.8 → 110.1 | 65 | 144 |
| Forest | 109.2 → 105.1 | 104.8 → 108.5 | 65 | 144 |
| 17 infected | 182.4 → 152.6 | 109.3 → 112.9 | 65 | 144 |

The median time from clicking Play to the first synchronized frame across two Vite starts per build was **9,790 → 9,933 ms**. It includes local loading, asset preparation, scene building and shader warm-up. Browser caches and load order can affect these two samples. Scene reset times are medians with resources already resident. Peak heap is the largest sampled JS heap across the runs. Texture and geometry counts are the maximum values reported by Three.js. They do not measure total GPU memory.

### Where the frame time went

| Scene | JS simulation in ms | CPU draw submission in ms | CPU total in ms | WebGL timer in ms | Timer samples |
| --- | ---: | ---: | ---: | ---: | ---: |
| City | 0.56 → 0.35 | 4.19 → 4.45 | 4.75 → 4.80 | 29.70 → 24.82 | 37 → 41 |
| Forest | 0.21 → 0.31 | 1.89 → 2.83 | 2.10 → 3.14 | 15.46 → 19.85 | 56 → 47 |
| 17 infected | 1.08 → 1.18 | 5.55 → 6.26 | 6.62 → 7.44 | 30.32 → 33.44 | 34 → 33 |

The opt-in [sampler](../../src/frame-sampler.js) timed a separate pass per build. The [earlier game](cpu-before.json) received the same 1.7 sampling code as [the new build](cpu-after.json), so the export format identifies both files as 1.7. Each file includes the individual frame intervals and asynchronous WebGL samples. CPU submission includes scene preparation and calls to the browser graphics API. The WebGL interval overlaps CPU work. Summing the two would overstate the frame cost.

On this host, software rendering was the largest measured cost. Submitting the scene took longer than simulating movement and infected behavior. The 17-actor fight also spends time updating poses and streaming joint data. The game only creates timer queries during the user-initiated benchmark. Unsupported timers are shown as unavailable.

### Adaptive on this computer

| Scene | Adaptive FPS | Mean ms | P95 ms | Draw size | Frames |
| --- | ---: | ---: | ---: | ---: | ---: |
| City | 22.61 | 44.2 | 50.0 | 512×288 to 640×360 | 136 |
| Forest | 44.72 | 22.4 | 33.4 | 512×288 to 512×288 | 269 |
| 17 infected | 26.27 | 38.1 | 66.7 | 512×288 to 512×288 | 158 |

This [single pass](adaptive.json) illustrates the automatic resolution controller. It uses a different pixel budget and is separate from the fixed-size comparison. Adaptive reacts to repeated late frames and delays an upward change after an unsuccessful increase. It controls sun and flashlight shadow resolution separately from the color buffer. High retains its larger atlases, normal maps and atmospheric passes.

### Blackout stress test

The [Pine Watch defense](../../tests/surge.mjs) is a fourth test unique to this release. It starts a 45-second defense with four stations online, a storm, an active flashlight and 17 infected. We measured the opening six seconds of strafing and firing in each of 3 runs on Adaptive. The game averaged **27.7 FPS**. Median P95 was **50.1 ms**. We verified movement, shots, live AI, elapsed defense time, rain and the flashlight in each run. [See the frame intervals and CPU and WebGL samples](surge.json).

### Visibility and shadows

| Area | Views | Triangles with wall culling off | Triangles with it on | Skipped | Pixels changed |
| --- | ---: | ---: | ---: | ---: | ---: |
| City | 48 | 16,589 | 12,209 | 26.4% | 0 |
| Forest | 48 | 7,409 | 6,907 | 6.8% | 0 |
| Horde | 48 | 20,046 | 15,664 | 21.9% | 0 |
| Interiors | 120 | 10,883 | 7,368 | 32.3% | 0 |

The [visibility test](../../tests/occlusion.mjs) drew each view twice, with the wall occluders disabled and enabled. We read both color buffers before grading and the first-person overlay. All 264 pairs were pixel-identical. This isolates wall culling within 1.7. The [raw results](visibility.json) include six views of each of the 20 interiors. Dynamic doors and walls invalidate visibility when opened or destroyed. A [separate test](../../tests/lighting.mjs) switches presets while playing, checks that moving the beam leaves a stationary sun atlas alone and verifies that infected cast flashlight shadows on High.

## Matched views

These High screenshots use the same camera setups in both builds. Click a picture for the original PNG. The [before](before/) and [after](after/) directories also include the Performance views used to check the lower setting.

| Scene | Close Quarters | Blackout |
|---|---|---|
| City | [![City before](preview/city-before.jpg)](before/city-high.png) | [![City in 1.7](preview/city-after.jpg)](after/city-high.png) |
| Forest | [![Forest before](preview/forest-before.jpg)](before/forest-high.png) | [![Forest in 1.7](preview/forest-after.jpg)](after/forest-high.png) |
| Horde | [![Horde before](preview/horde-before.jpg)](before/horde-high.png) | [![Horde in 1.7](preview/horde-after.jpg)](after/horde-high.png) |
| Storm | [![Storm before](preview/rain-before.jpg)](before/rain-high.png) | [![Storm in 1.7](preview/rain-after.jpg)](after/rain-high.png) |

## Playthrough and release checks

- [Full Blackout route](../../tests/blackout-route.mjs) walks a seeded run through the same movement and interaction code as normal play. It gathers fuel, starts four stations and finishes the defense with damage and supplies active. The player starts with the standard inventory and travels on foot. Seed 1701 reached **Lights on** in 132.2 simulated seconds with 81 HP and 15 kills. All 45 seconds counted inside the final perimeter.
- [Encounter fixtures](../../tests/blackout.mjs) passed 100 checks. They move directly between test locations to cover all eight fixed fuel sites, five caches, four broadcasts, local construction, storage, repairs, persistent damage, detection, lures and interruption or reload during a defense.
- [Production browser test](../../tests/play-blackout.mjs) starts at the title screen, changes radio channels, pins a station, saves and reloads through Continue, walks to the Main Street cabinet and starts the generator. The [Story route](../../tests/story-route.mjs) reached **All aboard**. Separate checks passed for Last ferry, Night watch, Extraction, eight days of Endless play, movement and combat.
- [A Story checkpoint from the previous release](../../tests/legacy-save.mjs) loaded with its characters, barricade, shattered glass, inventory, time, battery and enemy health intact. The 2,363 old collision entries kept their indices.
- The [film](https://raw.githubusercontent.com/evilchinesefood/Afterlight/main/media/Afterlight-1.7-Blackout.mp4) uses scripted in-engine encounters, selected time and weather, and an overlaid caption track. The simulation steps at 60 Hz, with 30 captured frames per second. It replays the game's audio events through the Web Audio engine in stereo. Its closing card uses the independent real-time measurements above. The clip's playback rate is unrelated to live FPS.
- The [watch page test](../../tests/watch.mjs) verified playback, seeking, image comparison and page widths of 320, 390, 768, 921 and 1420 pixels. The downloaded MP4, PDF and ZIP matched the three release files byte for byte.
- The release includes an [asset and license list](../../public/ASSETS.txt). All new world models, materials, sound cues and animations were made for Afterlight. The menu illustration was generated with OpenAI ImageGen. The game continues to use its existing third-party libraries, typefaces and licensed source recordings and textures.

## Reproduce the paired measurements

Run the previous and current checkouts on ports 3036 and 3037. Install dependencies with `npm ci` and start each with `npm run dev -- --port PORT`. On a Linux desktop with Chromium, run the following in the 1.7 checkout. Set `CHROME` if Chromium is installed at a different path. The source comparison uses development builds to expose deterministic test controls. The production menu includes a standalone benchmark.

```sh
export MESA=1 RUNS=6
export BEFORE=http://127.0.0.1:3036/ GAME_URL=http://127.0.0.1:3037/
OUT=/tmp/first SHOTS=1 CULL=48 node tests/potato.mjs
OUT=/tmp/second BEFORE=http://127.0.0.1:3037/ GAME_URL=http://127.0.0.1:3036/ SCENES=forest,horde,city node tests/potato.mjs
node tests/summary.mjs /tmp/first /tmp/afterlight-1.7.json /tmp/second
RESULT=/tmp/device.json node tests/device.mjs
QUALITY=auto RESULT=/tmp/adaptive.json node tests/device.mjs
RUNS=3 RESULT=/tmp/surge.json node tests/surge.mjs
npm run blackout
node tests/lighting.mjs
node tests/legacy-save.mjs
```
