# CPU assist

This optional graphics setting is for computers running WebGL on the CPU. Adaptive, High and Performance continue to use WebGL directly. Only CPU assist loads `public/assist.wasm`. The offline build embeds a copy.

## How it works

* [The bridge](../../src/cpu-assist.js) uses the same active camera, visible index streams, poses, mipmapped materials and instance transforms as the Three.js world. The software path targets the pixel area of a 384 × 216 image at 16∶9. A different aspect ratio keeps the same pixel budget.
* [The rasterizer](assist.c) clips near-plane crossings, transforms referenced vertices once per draw, shades the crowd with two-joint skinning and blends its injury textures. It rasterizes opaque surfaces into a colour image and inverse-depth buffer. It uses nearest mip samples and simpler diffuse lighting. The image is visibly softer than the regular presets.
* The bridge merges both images into the current WebGL render target. Glass, shadows, sky, rain, effects, the first-person view and the final colour pass still use WebGL. The original Three.js path also handles materials and buffers outside the supported layouts. The regular visibility checks and in-game counters include the offloaded triangles.
* A fixed WebAssembly memory reserves 256 MiB of address space for the texture cache, actor data, geometry and scratch space. A GPU-backed browser is generally better served by Adaptive. A browser unable to compile the SIMD module falls back to Performance.

## Rebuild and test

The source is original to this project. The module is freestanding with no imported functions. The regular game build uses the checked-in binary. To rebuild, install Zig 0.14.1 and run these commands from the project root.

```sh
sh tools/raster/build.sh
node tests/assist.mjs
```

Set `ZIG` to choose a different executable path. The Camera and Stream layouts in the C file and the typed array offsets in the bridge must match. The tests check the shipped module, the depth and near-plane conventions, skinning, injury maps and buffer capacities.

Use `ACTORS=24 QUALITY=cpu SCENES=hold RUNS=3 node tests/potato.mjs` for a separate timed defense with turning and firing.

With the development or production page available at `GAME_URL`, run `node tests/assist-play.mjs` to exercise switching, resizing, an encounter, and the unsupported-browser path. Use `STANDALONE=1` with the offline HTML to check that no extra network requests are made after the initial page load.
