# Street Level art and capture tools

The models, packaging, markings and paint in this folder are original Afterlight artwork. See the [asset register](../../public/ASSETS.txt) for the rest of the game. All commands run from the repository root. Use Node 22.12 or later, Chromium and the pinned packages installed by `npm ci`. The preview and film commands also need FFmpeg with libwebp, libx264 and AAC, and ffprobe.

## Surface sheets

```sh
export CHROME=/usr/bin/chromium
npm run bake:street
```

The eight ready-to-use files in [public/world](../../public/world/) are included in the checkout. Only rebuild them when editing the artwork. Chromium's font fallback and WebP encoder can differ slightly across machines. The camp generator loads the existing Caveat font from `src/journal.css`. The generators use seeded noise and draw the lettering, wear, joints, reflections, seams and stains with Canvas 2D. They need no downloads.

| File | Models and layout |
| --- | --- |
| motor.js | [Passenger cars](../../src/motor.js) and [vans](../../src/vans.js) |
| transit.js | [County bus and freight truck](../../src/transit.js) with [transit tile layout](../../src/transit-layout.js) |
| forestry.js | [Drivable vehicle and cab](../../src/forestry.js) |
| camp.js | [Field shelters, portable radio and fire drums](../../src/camp-kit.js) and [handwritten camp notices](../../src/camps.js) |
| litter.js | [Loose debris, bicycles, carts and salvage](../../src/roadside-models.js) and [ground placement](../../src/roadside.js) |
| make-furniture.mjs | [Street furniture](../../src/furniture.js) and [sidewalk layouts](../../src/sidewalks.js) |
| stores.js | [Cases, supplies and relay](../../src/stores.js) and [radio mast](../../src/mast.js) |
| trade.js | [Shop fittings, cartons and packages](../../src/shops.js) and municipal van markings |

Use `node tools/street/bake.mjs motor trade` to update individual sheets. Run `node tools/street/make-furniture.mjs public/world/furniture.webp` for the separate street furniture generator. [street-tiles.js](../../src/street-tiles.js) shares texture coordinates between painting and modelling. Smaller sheets for [field supplies](../../src/field-kit.js), [signs](../../src/pickup-signs.js) and [Route 8](../../src/highway.js) are drawn at load.

In the standalone game, [offline.mjs](../../offline.mjs) embeds the painting programs for motor, stores, litter, transit and trade. They recreate those five sheets in memory. The remaining WebPs are embedded as data URLs. This keeps the complete offline ZIP under 25 MiB. The hosted game uses the pre-rendered WebPs for all eight.

## Geometry, visibility and compatibility

[scenery.js](../../src/scenery.js) selects models using distance and projected scale. The highest-detail meshes are shared by nearby copies. The medium and distant copies share an indexed batch per material. Only the visible index range changes when walking. Nearby candidates retain a four-metre margin. The renderer rebuilds the list when the camera travels beyond it or the projected scale grows. Separate indices are used for sun and lamp shadows. Large objects can have a collision owner so their mesh stops drawing immediately on destruction or pickup.

The existing building, road and power-grid entries retain their order because a save identifies altered surfaces by index. New curbside collisions are appended in `ctx.finishStreet` once the earlier sites have been created. Place new freestanding props after this step or extend the placement arrays at the end. Check both the interaction prompt and the path beside each addition.

## Live tests

Run `node tests/street-cull.mjs` to compare the short list with a full scan across 1,100 views, six resolutions and 1,800 test objects. The check also verifies separate shadow indices and the disappearance and return of objects.

Start `npm run dev` in one terminal. For a paired run serve the unmodified v1.9.0 tag on port 3001 in a second checkout. Use a trailing slash for both URLs.

```sh
export GAME_URL=http://127.0.0.1:3000/
export BEFORE=http://127.0.0.1:3001/
npm run test:street
QUALITY=cpu npm run test:street
node tests/legacy-save.mjs
OUT=/tmp/street-cpu QUALITY=cpu ACTORS=24 RUNS=3 node tests/potato.mjs
OUT=/tmp/street-performance QUALITY=low ACTORS=24 RUNS=3 node tests/potato.mjs
```

On a Linux desktop with Mesa set `MESA=1` for a visible Chromium window. Keep other graphics jobs separate from the paired measurements. The [release report](../../reports/street/) describes the capture conditions and measured results.

To isolate the cost of submitting the new models, run `QUALITY=cpu OUT=/tmp/street-cpu-cost node tests/street-cost.mjs` and repeat with `QUALITY=low` and a different output prefix. The script writes a JSON file for each preset. Compare `all` with `wo` for full draws and draws without the named street batches. The first number includes a synchronous readback, the second ends at submission and the third sums the time in individual draw calls. These are diagnostic timings in milliseconds. Use `tests/potato.mjs` for real-time gameplay FPS.

## Comparison images and stereo film

```sh
BASE=1 GAME_URL="$BEFORE" node tests/street-shots.mjs
node tests/street-shots.mjs
node tools/street/previews.mjs
OUT=/tmp/street-film npm run reel:street
npm run package:offline
npm run build
```

The two sets of 30 frames share the cameras in [street-shots.mjs](../../tests/street-shots.mjs). Pass `SHOTS=police,bag,relay` to retake a subset. The split view loads full images on selection and uses small previews for the other choices.

[street-reel.mjs](../../tests/street-reel.mjs) runs a fixed 60 Hz simulation and records every other frame. `FIRST` and `LAST` delimit a retake in an existing frame directory, with the last frame excluded. The recorder still plays through the entire simulation to regenerate the audio timeline. The audio mix uses the game's sound engine and driving speed. The film runs for 26 seconds and has 780 frames. Use the real-time benchmark for performance measurements.

After building, run `npm run static` and `GAME_URL=http://127.0.0.1:4173/ node tests/street-gallery.mjs`. This checks all 30 full-resolution pairs, five screen widths, deep links, keyboard and pointer controls, video playback, seeking and download contents. The final web build clears `dist`, so run the single-file check before rebuilding the website.
