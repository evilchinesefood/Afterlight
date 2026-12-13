# Afterlight · Close Quarters

[Play](https://afterlight-greyhaven.knitcharm4.chatgpt.site/) · [Video and interactive comparison](https://afterlight-greyhaven.knitcharm4.chatgpt.site/watch.html) · [Device benchmark](https://afterlight-greyhaven.knitcharm4.chatgpt.site/?benchmark=1) · [Source and license register](../../public/ASSETS.txt)

[Download the PDF](Afterlight-Close-Quarters.pdf) · [Report font credits](PDF-FONTS.txt) · [MP4 with sound](https://raw.githubusercontent.com/evilchinesefood/Afterlight/main/media/Afterlight-Close-Quarters.mp4) · [Offline game for desktop](https://raw.githubusercontent.com/evilchinesefood/Afterlight/main/releases/close-quarters/Afterlight.zip)

## Live performance

**All three scenes missed the 60 FPS target on the software renderer.** City FPS decreased by 1.1%. Forest FPS decreased by 2.8%. Horde FPS increased by 14.8%. The same Performance preset, graphics settings, camera routes and audio levels were used for both builds. These figures describe the test machine. Use the in-game test for a hardware GPU measurement.

| Scene | Avg FPS | Mean frame time | P95 | Draw calls | Triangles |
|---|---:|---:|---:|---:|---:|
| City | 23.2 → 23.0 | 43.1 → 43.5 ms | 83.3 → 83.3 ms | 58.2 → 56.9 | 22,231 → 17,988 |
| Forest | 32.1 → 31.2 | 31.1 → 32.0 ms | 58.3 → 66.6 ms | 35.8 → 35.8 | 9,716 → 9,200 |
| Horde | 17.4 → 20.0 | 57.6 → 50.1 ms | 100.0 → 83.3 ms | 71.0 → 69.6 | 31,009 → 26,487 |

Mean time from pressing Play to the first synchronized game frame was **15.7 s → 10.4 s** across two launches per build. The development servers ran locally. These times include game initialization, asset preparation and first draw. They exclude title-screen loading.

| Scene | Setup time | Peak sampled JS heap | Frames measured |
|---|---:|---:|---:|
| City | 171.9 → 112.5 ms | 112.7 → 106.7 MiB | 1,682 → 1,663 |
| Forest | 97.6 → 109.3 ms | 111.6 → 104.9 MiB | 2,319 → 2,257 |
| Horde | 196.4 → 153.0 ms | 115.2 → 109.9 MiB | 1,257 → 1,444 |

Setup is the median time to reset the scene, position the camera, simulate 54 warm-up ticks and complete the first draw. The heap figure is the maximum of JavaScript memory samples taken every eight frames. It excludes GPU storage and native process memory.

The horde was faster in 11 of 12 matched runs. City and forest were faster in 5 of 12 each. The horde improved in both browser sessions, with six-run averages of 18.1 → 20.2 FPS and 16.6 → 19.7 FPS.

## What changed

* A solid wall can hide a group of faces, or a single panel if every vertex lies behind it. Glass, doors, destructible walls and moving objects cannot block this way. Independent sunlight checks preserve shadows from outside the camera view.
* Trees and bushes outside the view can contribute to the shadow refresh without drawing again into the camera. A single triangle projects the same cloud, sun and moon shader over the view.
* The loading screen now overlaps sound generation with world construction. Programs and resident textures are prepared before play. Local synthesis remains available for standalone files and browsers that block workers. The ammo counter and moving crosshair use cached layers.
* **X** plays a short inspection that yields to gameplay. The Vale has an illuminated dial and an empty pose. The Rook has a brass inlay and working lamps. The NYX has a tinted lens, a stable aiming mark and a live two-digit counter. All three readouts update within existing model batches.
* Rook pickups add up to two rounds on each sound cue. A partial top-up starts at the corresponding point in the animation and sound. Click to interrupt once ammo is available. A shove or switch also preserves completed pickups.
* Contact checks follow the animated head, torso, arms and legs of each infected. Reactions lean with the impact. The shot checks only nearby poses and reuses each one across multiple contacts.
* The title screen offers **Settings → Test this device**. Save results downloads a local JSON file with individual frame times, scene resolutions, shot counts and draw statistics.

## How the test ran

The baseline is [`f7411c0`](https://github.com/evilchinesefood/Afterlight/commit/f7411c0ff4c946def61d900b7d6d6e5d9a9682d5). Both versions ran in Chromium 156 on Mesa llvmpipe with a four-core CPU quota. A 1280 × 720 window used the fixed 704 × 396 drawing buffer. Audio was on at 80%. There was no hardware GPU. [Raw measurements](metrics.json) include all 12 runs per scene per build.

Every run used six seconds of real-time movement and camera turns after warm-up. The horde started with 17 infected and included live firing. Each scene alternated build order. A second browser session reversed the initial load order and rotated the order of scenes. The reported FPS divides total frames by elapsed time. Mean frame time is the inverse. Draw calls and triangles are weighted by frame count. P95 is the median of per-run 95th percentile frame times. The shared software renderer has run-to-run variation.

The [separate combat check](combat.json) tests firing, audio, reloads and switches. The [movement check](motion.json) includes Adaptive, which may lower internal resolution. Neither is pooled with the three-scene comparison.

## Visibility checks

[Raw visibility results](visibility.json) compare paired world buffers with wall culling off and on, before the hands and final postprocessing. The same view, lighting, pose and animation time are used for each pair. The interiors sweep looks both ways through opened entrances at every city site.

| Route | Views | World triangles with culling off → on | Changed pixels |
|---|---:|---:|---:|
| City | 48 | 16,679 → 12,538 | 0 |
| Forest | 48 | 7,180 → 6,715 | 0 |
| Horde | 48 | 20,150 → 16,005 | 0 |
| Interiors | 120 | 10,859 → 7,450 | 0 |

## Screenshots

The clip uses High, a stepped capture clock and a synchronized mix from game events. The live test results at the end come from the runs above. Screenshots below use identical scene setups. Open a frame for the original PNG.

### High

| Scene | Before | After |
|---|---|---|
| Main Street | ![Previous Main Street](before/city-high.png) | ![Updated Main Street](after/city-high.png) |
| Forest | ![Previous Forest](before/forest-high.png) | ![Updated Forest](after/forest-high.png) |
| Horde | ![Previous Horde](before/horde-high.png) | ![Updated Horde](after/horde-high.png) |
| Rain | ![Previous Rain](before/rain-high.png) | ![Updated Rain](after/rain-high.png) |

### Performance

| Scene | Before | After |
|---|---|---|
| Main Street | ![Previous Main Street](before/city-low.png) | ![Updated Main Street](after/city-low.png) |
| Forest | ![Previous Forest](before/forest-low.png) | ![Updated Forest](after/forest-low.png) |
| Horde | ![Previous Horde](before/horde-low.png) | ![Updated Horde](after/horde-low.png) |
| Rain | ![Previous Rain](before/rain-low.png) | ![Updated Rain](after/rain-low.png) |

## Reproduce

Run both revisions with their dependencies installed on separate Vite ports. These commands use a local desktop Chromium with Mesa and the current revision's test harness. Set DISPLAY appropriately. The test APIs are development-only.

```sh
export MESA=1 RUNS=6
export NEW=http://127.0.0.1:3033/ OLD=http://127.0.0.1:3032/
BEFORE=$OLD GAME_URL=$NEW SHOTS=1 CULL=48 OUT=/tmp/first node tests/potato.mjs
BEFORE=$NEW GAME_URL=$OLD SCENES=forest,horde,city OUT=/tmp/reverse node tests/potato.mjs
node tests/summary.mjs /tmp/first /tmp/report.json /tmp/reverse
GAME_URL=$NEW npm test
GAME_URL=$NEW RESULT=/tmp/report.json VIDEO=/tmp/Afterlight.mp4 npm run reel
```

The reel command requires FFmpeg and Chromium with H.264 support. To try the same routes without a checkout, open the [device test](https://afterlight-greyhaven.knitcharm4.chatgpt.site/?benchmark=1).
