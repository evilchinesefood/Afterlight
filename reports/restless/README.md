# Afterlight 1.9 · Restless

[Play](https://afterlight-greyhaven.knitcharm4.chatgpt.site/) · [Film and sliding comparisons](https://afterlight-greyhaven.knitcharm4.chatgpt.site/watch.html) · [Download MP4](https://afterlight-greyhaven.knitcharm4.chatgpt.site/downloads/Afterlight-1.9-Restless.mp4) · [Test this device](https://afterlight-greyhaven.knitcharm4.chatgpt.site/?benchmark=1)

## Proportions and expressions

The new cast uses the same eighteen-joint rig for all infected and survivors. The hands rest near the thighs. Shoulders, elbows, wrists and fingers move separately. An articulated jaw, weighted lips, eyelids, brow tension and asymmetric head motion give each encounter an expression. Each outfit is fitted over the same morphs as the body, with lined cuffs, inner collars and a continuous lighting surface at skin seams.

The pictures below were captured in the game on the High preset. Each pair uses the same camera, lens, time of day and location across releases. The press camera hides the HUD and first-person equipment for the comparisons. Open an image at its original size to inspect it.

| Scene | 1.8 · Arsenal | 1.9 · Restless |
| --- | --- | --- |
| Resting arm reach and proportions | [![Six original infected](lineup-before.jpg)](lineup-before.jpg) | [![Six new infected](lineup-after.jpg)](lineup-after.jpg) |
| Wounds and expressions | [![Old faces](faces-before.jpg)](faces-before.jpg) | [![New faces](faces-after.jpg)](faces-after.jpg) |
| Reach during a strike | [![Old strike](attack-before.jpg)](attack-before.jpg) | [![New strike](attack-after.jpg)](attack-after.jpg) |
| Cal at South Camp | [![Old mechanic](cal-before.jpg)](cal-before.jpg) | [![New mechanic](cal-after.jpg)](cal-after.jpg) |
| Mara at Greyhaven Hospital | [![Old medic](mara-before.jpg)](mara-before.jpg) | [![New medic](mara-after.jpg)](mara-after.jpg) |
| Conversation distance | [![Old eyes and clothing](medic-before.jpg)](medic-before.jpg) | [![New eyes and clothing](medic-after.jpg)](medic-after.jpg) |

[Cal close up](mechanic.jpg) · [June in Blackout](june.jpg) · [Toll keeper in Blackout](keeper.jpg)

## Twenty-four infected

[![Twenty-four infected approaching on Main Street](horde.jpg)](horde.jpg)

Seven in front, eight in the middle and nine at the back. The [cast list](horde.json) records each character in row order by seed, behaviour, upper garment, visible hair or headwear, equipment, face chart, injury index and height in centimetres. The [casting script](../../tests/cast-list.mjs) reconstructs all other parameters, including the dyes, build and facial shape.

[![All 24 portraits taken in the game](portraits.jpg)](portraits.jpg)

The portrait sheet uses exactly the same 24 residents. Read each row from left to right. The order matches the street shot's front, middle and back rows. The camera follows each head joint and the game renders each view on Main Street in morning light.

This group includes 18 face charts, all three adult age ranges, ten upper garments, five kinds of footwear and eight facial injury patterns. Heights span 1.57–2.04 m. The spawning system scores candidates against the whole group before constructing their meshes. Saves store the selected identities. The four named survivors retain their own appearances.

## Movement and attacks

[![First-person gameplay with the regular HUD](charge.jpg)](charge.jpg)

The [26-second film](../../media/Afterlight-1.9-Restless.mp4) opens with the shamble, an expression study and the group. The walker arrives at 11 seconds, the stalker at 15 and the brute at 22.5. Cal and Mara appear between the last two encounters. The camera tracks a staged cast for the opening and survivor shots. The three first-person fights use the actual AI, damage, camera and event sounds. The [contact log](timeline.json) records health changes on the simulation clock.

The film runs two 60 Hz simulation ticks per output frame and renders the in-game audio events at 48 kHz. Capture uses a fixed clock so the 30 FPS video stays in sync on slower hosts. Live rendering is measured separately.

## Frame rate in the browser

**The software-rendered browser did not hold 60 FPS.** During the 24-infected fight, Performance averaged 22.5 FPS. CPU assist averaged 52.6 FPS with normal display timing and 75.0 FPS uncapped. The slowest frames still exceeded the 16.7 ms budget.

| Release and preset | City FPS | Forest FPS | 17 infected | 24 infected | 24 infected P95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1.8 · Performance | 26.6 | 37.9 | 21.4 | — | — |
| 1.9 · Performance | 31.4 | 38.7 | 22.1 | 22.5 | 66.7 ms |
| 1.9 · CPU assist | 59.5 | 59.2 | — | 52.6 | 33.4 ms |
| 1.9 · CPU assist, uncapped | 105.5 | 126.0 | — | 75.0 | 27.8 ms |

Chromium 156.0.8078.79 ran in a 1280 × 720 window on Xorg and Mesa llvmpipe (LLVM 19.1.7) with a four-core CPU quota and audio at 80%. This machine had no hardware GPU. Use [Test this device](https://afterlight-greyhaven.knitcharm4.chatgpt.site/?benchmark=1) to measure a different browser. The on-device report can be saved as JSON.

Performance renders at 704 × 396 in this window. The opt-in [CPU assist](../../tools/raster/) setting renders at 384 × 216 with simpler lighting and softer detail. The HUD stays at display resolution. CPU assist is a different quality setting. Only the Performance rows compare like for like across versions.

Each entry covers three six-second passes on the same route, after shader warmup. FPS is the total frame count divided by total seconds. P95 is the median of the three per-run 95th-percentile frame times. The uncapped pass uses Chromium's `--disable-frame-rate-limit` and `--disable-gpu-vsync` flags to measure throughput. Normal play uses browser display timing. No frames were generated or duplicated to raise a score.

The player strafes and turns throughout each pass and fires in the horde test. The group begins with 24 infected in view. Enemies approach, attack or die during the test. “In view” counts visible actors inside the camera frustum, including those partly hidden behind others. The shots and movement below are means per fight.

| Data | Peak in view | Mean in view | Shots | Movement | Frames over 17 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| [horde-24](horde-24.json) | 24 | 22.3 | 30 | 23.2 m | 96.6% |
| [cpu](cpu.json) | 24 | 21.4 | 30 | 23.2 m | 11.5% |
| [uncapped](uncapped.json) | 24 | 21.9 | 30 | 23.2 m | 15.2% |

### Public benchmark

The production build also ran the [in-game device test](https://afterlight-greyhaven.knitcharm4.chatgpt.site/?benchmark=1). This single pass sampled CPU and GPU timings during play. It averaged 57.0 FPS in the city, 54.5 FPS in the forest and 48.9 FPS in the fight. The [downloaded frame log](device.json) confirms 24 infected in view at peak, 21.4 on average and 30 shots. The test verified that both saved progress and the player's previous settings were intact on return. Timing varies with host load.

[![Production build's device report](device.jpg)](device.jpg)

### Holding position

A separate three-run test kept the player in place while turning and firing at the same 24 infected. [CPU assist as shipped](hold.json) averaged 52.9 FPS with 75.6 draw calls. A [trial reusing a wider static background](hold-experiment.json) took only 46.4 calls but averaged 51.5 FPS. Each version ran in its own browser session. The release keeps drawing fresh geometry in CPU assist. Other presets retain their original caching behaviour.

### Measurements by run

| Data | Scene | FPS by run | Mean frame | P95 | Calls | Triangles | Reset | JS heap |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [before](before.json) | City | 27.9 / 24.3 / 27.5 | 37.6 ms | 66.6 ms | 60.7 | 17117 | 67 ms | 127 MiB |
| [before](before.json) | Forest | 37.9 / 37.2 / 38.6 | 26.4 ms | 33.4 ms | 36.0 | 9169 | 44 ms | 125 MiB |
| [before](before.json) | 17 infected | 20.3 / 21.9 / 21.8 | 46.8 ms | 83.3 ms | 76.4 | 25670 | 130 ms | 131 MiB |
| [after](after.json) | City | 31.7 / 31.7 / 30.9 | 31.8 ms | 50.0 ms | 60.8 | 17352 | 73 ms | 188 MiB |
| [after](after.json) | Forest | 40.6 / 38.8 / 36.7 | 25.8 ms | 33.4 ms | 35.9 | 9140 | 46 ms | 187 MiB |
| [after](after.json) | 17 infected | 21.3 / 23.9 / 21.1 | 45.3 ms | 66.8 ms | 76.5 | 31084 | 89 ms | 190 MiB |
| [horde-24](horde-24.json) | 24 infected | 22.4 / 23.0 / 21.9 | 44.5 ms | 66.7 ms | 77.2 | 32394 | 242 ms | 202 MiB |
| [cpu](cpu.json) | City | 59.7 / 58.8 / 59.8 | 16.8 ms | 16.8 ms | 60.4 | 14559 | 102 ms | 205 MiB |
| [cpu](cpu.json) | Forest | 59.0 / 58.9 / 59.8 | 16.9 ms | 16.8 ms | 37.0 | 8827 | 69 ms | 187 MiB |
| [cpu](cpu.json) | 24 infected | 49.2 / 56.4 / 52.2 | 19.0 ms | 33.4 ms | 76.5 | 25275 | 129 ms | 194 MiB |
| [uncapped](uncapped.json) | City | 107.5 / 104.6 / 104.3 | 9.5 ms | 15.0 ms | 60.4 | 14548 | 80 ms | 190 MiB |
| [uncapped](uncapped.json) | Forest | 125.4 / 123.1 / 129.4 | 7.9 ms | 12.4 ms | 37.0 | 8860 | 50 ms | 186 MiB |
| [uncapped](uncapped.json) | 24 infected | 74.6 / 70.6 / 79.7 | 13.3 ms | 27.8 ms | 76.5 | 25025 | 130 ms | 192 MiB |

The reset column measures preparing each route through its first synchronized frame. Heap figures are the mean of per-run peaks reported by Chromium for JavaScript. They exclude graphics driver allocations. CPU assist reserves a separate 256 MiB WebAssembly address range.

The new models increased the first load on Performance. Encoded resource bytes rose from 10.68 MB to 21.29 MB. A single cold start from Play to the first synchronized frame took 9.63 s in 1.8 and 11.16 s in 1.9. Each launch includes local audio generation and shader warmup. Cold start varies between launches.

## Game checks

* [Anatomy and variety](../../tests/actors.mjs) tests 64 mixed and 192 single-role groups of 24 for distinct outfits and identities. It also measures the poses of 48 animated infected and all four survivors. On the reference 1.737 m body the upper arm is 30 cm from shoulder to elbow, the forearm is 25 cm, the thigh is 43.5 cm and the lower leg is 40.7 cm. Height scales all four together. The tests check idle wrist and fingertip height, joint weights, foot planting, stride reversal, pounce height, elbow bend and the recovery from each type of strike.
* [Crowd and level of detail](../../tests/crowd.mjs) checks the shared draw, movement of the two-joint palette, the high-detail face on Adaptive and the fallback to individual rendering. [CPU assist](../../tests/assist.mjs) checks the binary shipped to players, including clipping, a moving two-joint skin and texture coverage.
* Browser checks cover real-time movement and combat, Blackout and Story encounters, Extraction, day eight of Endless, restart and [resuming an Arsenal save](../../tests/legacy-save.mjs). The [settings test](../../tests/assist-play.mjs) covers changing graphics quality while playing, a resize and a browser that cannot compile the SIMD module. The [film test](../../tests/watch.mjs) checks mobile and desktop layouts, image controls, playback, a failed transfer, retry, forward and backward seeks and the downloaded file.

## Reproducing the captures and measurements

Use a development build with `npm ci` and `npm run dev`. The scripted routes need the development controls, which the public release omits. Set `CHROME` to your Chromium executable. For a headed browser on Linux, set `MESA=1` and use an active X display. Check the reported renderer before comparing results. The release measurements used Vite development builds with the [local file fixture](../../tests/built-fixture.mjs) in Playwright. No network transfer time is inferred from that setup.

Run the older development game from a separate checkout of `49f2911`. Use its address for `PREVIOUS`. All commands use the 1.9 tests. Change the two addresses as needed.

```sh
export PREVIOUS=http://127.0.0.1:3001/
export GAME_URL=http://127.0.0.1:3000/
export RUNS=3 MESA=1
BASE=1 GAME_URL=$PREVIOUS node tests/cast-gallery.mjs
node tests/cast-gallery.mjs
node tests/cast-portraits.mjs
node tests/travellers.mjs
npm run reel:restless

GAME_URL=$PREVIOUS OUT=/tmp/al-18 node tests/potato.mjs
OUT=/tmp/al-19 node tests/potato.mjs
ACTORS=24 SCENES=horde OUT=/tmp/al-24 node tests/potato.mjs
ACTORS=24 QUALITY=cpu SCENES=hold OUT=/tmp/al-hold node tests/potato.mjs
ACTORS=24 QUALITY=cpu OUT=/tmp/al-cpu node tests/potato.mjs
ACTORS=24 QUALITY=cpu UNCAPPED=1 OUT=/tmp/al-raw node tests/potato.mjs
node tests/cast-report.mjs /tmp/al-18/metrics.json /tmp/al-19/metrics.json \
  /tmp/al-24/metrics.json /tmp/al-cpu/metrics.json /tmp/al-raw/metrics.json
```

FFmpeg and FFprobe are required for the film. Set `OUT` when capturing to write to a scratch directory. Run the comparison in a clean working copy because the gallery and report commands refresh the checked-in evidence by default.

## Asset sources

* [Source manifest](../../tools/actors/sources.json) lists 35 pinned MakeHuman data files plus the MakeHuman System Assets CC0 archive, including the 165 archive entries used. The adult base, weights, morphs, textures, eyes, teeth, eyebrows, hair, garments and shoes are CC0 1.0. No assets came from commercial games.
* [Bake instructions](../../tools/actors/) cover the original rig adaptation, garment fitting, new surface detail, the wardrobe atlas, injuries and simplified mesh layers. Animation, casting, equipment detail, procedural damage, the capture tools and the [CPU assist renderer](../../tools/raster/) are original project work.
* [Full asset and license register](../../public/ASSETS.txt) includes the font used on fabric labels, reusable scenery and audio from the earlier builds.
