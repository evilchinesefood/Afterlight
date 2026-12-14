# Afterlight 1.10 · Street Level

[Play Afterlight](https://afterlight-greyhaven.knitcharm4.chatgpt.site/) · [Compare 30 scenes](https://afterlight-greyhaven.knitcharm4.chatgpt.site/street.html) · [Watch with sound](https://afterlight-greyhaven.knitcharm4.chatgpt.site/street.html#tour) · [Download MP4](https://afterlight-greyhaven.knitcharm4.chatgpt.site/downloads/Afterlight-1.10-Street-Level.mp4) · [Offline game](https://afterlight-greyhaven.knitcharm4.chatgpt.site/downloads/Afterlight-1.10-Street-Level.zip)

## On foot and behind the wheel

[![Starting on Main Street with the HUD and infected present](play.jpg)](play.jpg)

| Scavenging near the bicycle | Driving east on Route 8 |
| --- | --- |
| [![Backpack and action prompt](loot.jpg)](loot.jpg) | [![In the forestry truck at speed](drive.jpg)](drive.jpg) |

These three frames use the first-person camera with the normal HUD on High at 1600 × 900. In the first minute you can see the patrol car, a bicycle, the pack, field rations and the quarantine barriers. Turn around to find the first drivable truck. The other one is on Route 8.

## Matched views

[Open the gallery](https://afterlight-greyhaven.knitcharm4.chatgpt.site/street.html) and drag the vertical divider. The arrow keys work when the divider has focus. Select either full-size link to open the original 1920 × 1080 frame. Each pair uses the same viewpoint, lens, simulation time and High preset. The comparison camera hides the HUD, cast and first-person overlay so you can see the scenery. Animated flames, atmosphere and light flicker can vary.

| Scene | 1.9 · Restless | 1.10 · Street Level |
| --- | --- | --- |
| [Patrol car](https://afterlight-greyhaven.knitcharm4.chatgpt.site/street.html?view=police) | [![Earlier patrol car](police-before.webp)](police-before.webp) | [![Updated patrol car](police-after.webp)](police-after.webp) |
| [Street drain](https://afterlight-greyhaven.knitcharm4.chatgpt.site/street.html?view=drain) | [![Earlier street drain](drain-before.webp)](drain-before.webp) | [![Updated street drain](drain-after.webp)](drain-after.webp) |
| [Backpack](https://afterlight-greyhaven.knitcharm4.chatgpt.site/street.html?view=bag) | [![Earlier backpack](bag-before.webp)](bag-before.webp) | [![Updated backpack](bag-after.webp)](bag-after.webp) |
| [Forestry cab](https://afterlight-greyhaven.knitcharm4.chatgpt.site/street.html?view=cockpit) | [![Earlier forestry cab](cockpit-before.webp)](cockpit-before.webp) | [![Updated forestry cab](cockpit-after.webp)](cockpit-after.webp) |
| [South Camp](https://afterlight-greyhaven.knitcharm4.chatgpt.site/street.html?view=camp) | [![Earlier south camp](camp-before.webp)](camp-before.webp) | [![Updated south camp](camp-after.webp)](camp-after.webp) |
| [North relay](https://afterlight-greyhaven.knitcharm4.chatgpt.site/street.html?view=relay) | [![Earlier north relay](relay-before.webp)](relay-before.webp) | [![Updated north relay](relay-after.webp)](relay-after.webp) |

## What changed

- Eleven vehicle designs span civilian cars, municipal vehicles, transit and freight. The close models have shaped body panels, wheel wells, tires, trim, grilles, badges and detailed glazing. A painted skyline and the in-game light direction supply moving reflections. The drivable forestry truck uses separate exterior and cab geometry.
- The curb has chipped sections, drains, leaf piles and glass. Maps, tickets, food wrappers and luggage collect near specific routes. Bicycles and carts are full models. The ground remains open for movement across small details.
- The 92 regular pickup locations have individual bodies and visible markers. A supply crate that used to overlap a dumpster sits clear of it. Items, badges and contact shadows disappear together when collected.
- The shops use sixteen fictional product designs, shelf strips and checkout equipment. Orbit Diner has vinyl booths and menus. The north relay has a lattice tower, dishes, cables and instruments. The two camps use sewn canvas, field equipment, hand-lettered notes and fire drums that share the street fire's smoke and weather response.

## Film

The [26-second tour](https://afterlight-greyhaven.knitcharm4.chatgpt.site/street.html#tour) was rendered from the game on High at 1920 × 1080. It uses staged camera moves and captions. The character cast and HUD were hidden for the tour. Both collections go through the usual interaction input. The truck accelerates past the bus to 44 km/h. Its speed drives the sound mix. Three distant vocal cues and the relay tone were cued for the film. The stereo audio was rendered through the game's sound engine and mastered for the clip.

The simulation advances in fixed steps of 1/60 second and every other frame is encoded. The resulting 780-frame film plays at 30 FPS. Real-time performance is measured independently below.

## Performance

**The four-core software renderer missed the 60 FPS target.** With normal browser pacing, CPU assist delivered 48.7 FPS in the city, 56.4 FPS in the forest and 42.6 FPS during the fight. The forest was faster than in 1.9. The city and the fight were slower. On the Performance preset, the same fight ran at 16.1 FPS. [Run the same three locations on your device](https://afterlight-greyhaven.knitcharm4.chatgpt.site/?benchmark=1).

The comparison uses [v1.9.0](https://github.com/evilchinesefood/Afterlight/tree/v1.9.0) and Street Level on the same Linux host. Chromium used ANGLE and Mesa llvmpipe with a four-core CPU quota, a 1280 × 720 viewport and sound at 80%. There was no hardware GPU available. The Performance preset used 704 × 396 internally and CPU assist used 384 × 216. The comparison images use High at a different resolution.

[The benchmark](../../tests/potato.mjs) alternated the order of the two builds for each scene and repetition. Each row reports the median of three six-second real-time runs per build after warming the scene. The camera turns and the player strafes throughout. The last scene begins with 24 infected. Every run checks that the player moved, the simulation remained active and WebGL reported no error.

The separate **uncapped** rows use Chromium with its frame limiter and GPU vertical sync disabled. They measure throughput under different browser settings. Use the first six rows to assess regular pacing. A higher 95th percentile frame time indicates more visible stalls.

| Preset | Scene | 1.9 FPS | 1.10 FPS | Mean frame time in ms, 1.9 → 1.10 | 95th percentile in ms, 1.9 → 1.10 |
| --- | --- | ---: | ---: | ---: | ---: |
| CPU assist | City | 52.0 | 48.7 | 19.2 → 20.5 | 49.9 → 50.0 |
| CPU assist | Forest | 51.7 | 56.4 | 19.3 → 17.7 | 49.9 → 16.8 |
| CPU assist | 24 infected | 47.7 | 42.6 | 21.0 → 23.5 | 33.4 → 50.0 |
| Performance | City | 25.3 | 23.7 | 39.6 → 42.2 | 83.3 → 83.3 |
| Performance | Forest | 31.8 | 35.1 | 31.5 → 28.5 | 66.7 → 50.0 |
| Performance | 24 infected | 20.7 | 16.1 | 48.3 → 62.0 | 83.3 → 116.7 |
| CPU assist, uncapped | City | 89.8 | 96.9 | 11.1 → 10.3 | 22.3 → 17.2 |
| CPU assist, uncapped | Forest | 112.1 | 115.9 | 8.9 → 8.6 | 15.4 → 13.4 |
| CPU assist, uncapped | 24 infected | 73.4 | 70.9 | 13.6 → 14.1 | 25.6 → 29.8 |

### Rendering work

The scene batches use shared geometry close to the camera, indexed batches at greater distances and separate geometry for shadow passes. Only visible scavenging markers are submitted. In the culling test the short list matched a full scan for 1,980,000 object and view combinations. New detail still takes memory and rendering time.

| Preset | Scene | Calls per frame, 1.9 → 1.10 | Triangles per frame, 1.9 → 1.10 | Peak JavaScript heap in MiB, 1.9 → 1.10 |
| --- | --- | ---: | ---: | ---: |
| CPU assist | City | 60.3 → 66.6 | 14,575 → 15,949 | 149.8 → 175.8 |
| CPU assist | Forest | 37.2 → 41.1 | 8,837 → 8,959 | 144.5 → 170.5 |
| CPU assist | 24 infected | 76.7 → 81.2 | 24,693 → 25,770 | 151.0 → 176.3 |
| Performance | City | 60.8 → 67.5 | 17,406 → 19,119 | 149.8 → 175.4 |
| Performance | Forest | 36.0 → 41.5 | 9,099 → 9,656 | 144.8 → 169.4 |
| Performance | 24 infected | 77.1 → 83.5 | 30,403 → 34,363 | 150.9 → 176.3 |

The renderer includes CPU-assisted draws in its counters. JavaScript heap is a sampled peak. It excludes some browser and graphics allocations. Startup covers the initial play click through the first synchronized frame in a local file fixture. Each startup is a single sample and includes shader compilation. Public download speed depends on the connection.

| Raw measurements | 1.9 local startup | 1.10 local startup |
| --- | ---: | ---: |
| CPU assist | [15.47 s](cpu-before.json) | [16.07 s](cpu-after.json) |
| Performance | [11.93 s](webgl-before.json) | [14.88 s](webgl-after.json) |
| CPU assist, uncapped | [15.22 s](uncapped-before.json) | [17.61 s](uncapped-after.json) |

### Cost of the street models

A [separate diagnostic](../../tests/street-cost.mjs) held a horde in place and repeatedly moved the camera through the same arc. It reversed the order of the rendering tests each pass. One test drew the complete scene. Another skipped the named street batches. Each sample included 16 draws followed by a synchronous readback. With [CPU assist](cost-cpu.json), the median of five samples was 9.98 ms with all objects and 8.32 ms with the groups omitted. [Software WebGL](cost-webgl.json) took 27.54 ms and 22.76 ms respectively. These differences include all the visible geometry in those batches, including models that replaced older ones. They measure rendering cost in isolation, separate from the real-time comparison above.

An experimental visibility check projected individual street triangles onto the pixel grid. All 48 paired views on each rendering path matched when the wind animation was held fixed. In nine alternating 24-frame blocks per setting, the check reduced triangle counts but increased median draw time from 8.18 to 8.31 ms on CPU assist and from 25.66 to 26.00 ms on software WebGL. The release keeps the faster, coarser visibility checks and the full set of models.

## Play and compatibility checks

| Test | Result |
| --- | --- |
| [Interactions](../../tests/street.mjs) | Found a clear standing position and the correct prompt for all 92 locations. Collected a backpack and a supply crate. The two markers and their shadows disappeared. |
| [Vehicles and destruction](../../tests/street.mjs) | Entered and exited both trucks, drove the Route 8 lane and checked a dumpster, bench, vending machine, parcel and concrete barrier before and after destruction. Save, reset and resume kept the intended changes. Passed on High and CPU assist. |
| [Visibility](../../tests/street-cull.mjs) | Matched an independent full scan during 1,100 camera poses. Checked model transitions, owner changes, rapid turns, graphics changes, distant moves and shadow-pass restoration. |
| [Checkpoint migration](../../tests/legacy-save.mjs) | Loaded an actual 1.9 Story checkpoint with its existing supplies, time, survivors, enemies, glass damage and barricade. All 2,369 prior collision entries matched in order. The new objects add 92 entries at the end. |
| [Extraction](../../tests/route.mjs), [Story](../../tests/story-route.mjs) and [Blackout](../../tests/blackout-route.mjs) | Completed extraction, read both camp logs on the way to **All aboard** and restored all four circuits on the way to **Lights on**. The Endless smoke test confirmed the supply drop. |
| [Regression suite](../../package.json) | `npm test` passed, including the cast, renderer, controls, grid, inventory and animation checks. An old marker test had been using a fraction of standing height on a moving character. The fixture now follows the animated pose used in the contact tests. |
| [Web and single-file builds](../../tests/assist-play.mjs) | Played the bundled HTML with network access disabled after the initial document load and verified no additional requests. Both builds passed movement, resizing, quality switching and fallback when WebAssembly SIMD was unavailable. |
| [Gallery](../../tests/street-gallery.mjs) | Confirmed 30 distinct 1080p pairs and both full-resolution links for each. Checked selection, divider controls and deep links at 320, 390, 768, 1024 and 1440 pixels. Tested stereo playback and forward and backward seeks on mobile and desktop layouts. Both older video galleries passed their tests. |

## Assets and builds

All eight new surface sheets, vehicle models, pickup meshes, labels, street props, camp equipment and shop displays were made for Afterlight. Rebuilding the sheets from the included scripts in the test environment produced byte-identical WebPs. The camp notes reuse the journal's Caveat font under the SIL Open Font License. The [asset register](../../public/ASSETS.txt) covers the new work and earlier models, scans, fonts, voices and libraries. [Artwork and test instructions](../../tools/street/) describe the model and texture sources and how to reproduce the tests, comparisons and film.

The [offline ZIP](https://afterlight-greyhaven.knitcharm4.chatgpt.site/downloads/Afterlight-1.10-Street-Level.zip) includes the game, asset register, character source manifest and earlier Arsenal guide. Extract the ZIP before opening Afterlight.html. Browser saves are local to the site and device. The current build doubles ammo pickups and capacity for all six weapons and updates older saves once. The film and performance figures show the original Street Level release.

| File | Size in bytes | SHA-256 |
| --- | ---: | --- |
| [Film](https://afterlight-greyhaven.knitcharm4.chatgpt.site/downloads/Afterlight-1.10-Street-Level.mp4) | 24,719,449 | `16ebb77646d896af527a4540e89c7a739d4a16ace9b8cb5f18d7d40f93c8dd9e` |
| [Offline game](https://afterlight-greyhaven.knitcharm4.chatgpt.site/downloads/Afterlight-1.10-Street-Level.zip) | 25,857,965 | `aaa0f6cd4d4bae314bd61b2e1703d2d63e34d56aadd089e11137dd6e8255dd00` |
