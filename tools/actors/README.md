# Building the Restless cast

The browser uses the three files in [public/actors](../../public/actors). A normal JavaScript build does not need Python, Blender, MakeHuman or a network connection to load third-party assets.

## Sources and rights

[sources.json](sources.json) records the input URLs, SHA-256 digests and every file read from the MakeHuman System Assets CC0 archive. The 35 data files in the pinned Git revision are geometry, rig data and morphs. The archive is a separate download. The MakeHuman program is not bundled. See the [asset register](../../public/ASSETS.txt) for credit, license and original work.

## Reproduce the assets

From the project root, run `npm ci` for the Barlow Condensed typeface on the cloth labels. Use a Python 3.12 virtual environment and install the versions below. The meshoptimizer binding may require a C++ compiler.

```sh
python3 -m venv .venv
. .venv/bin/activate
CC=gcc CXX=g++ python3 -m pip install -r tools/actors/requirements.txt
OPENBLAS_NUM_THREADS=1 python3 tools/actors/bake.py
node tests/actors.mjs
```

The first bake downloads the source files into `.cache/human`. Override that directory with `HUMAN_SOURCES`. The baker checks each input against the pinned digest on every run. Keep the manifest when moving the source cache. Pillow's WebP encoder and the mesh compiler can produce small binary differences across platforms.

## From bind pose to game

1. `source.py` reads the original morph targets, UVs, weights, and barycentric fits for clothing, accessories, eyes, teeth, eyebrows and hair.
2. `anatomy.py` converts the adult A-pose to a neutral standing rig measured in metres. It fits garments with each morph, reorients the elbows and palms, and projects the open-mouth expression onto the jaw hinge.
3. `bake.py` computes smooth normals and local occlusion with Embree across the uncut surface. It then removes covered skin, lines cuffs and collars, locks seams and simplifies the remaining layers. The binary contains quantized vertices, two joint weights, expression deltas and indexed levels of detail.
4. `fabric.py` computes distance to garment hems along the cloth. `wardrobe.py` and `trim.py` bake stitching, folds, age-specific faces, equipment labels and hair into a 4096 × 4096 atlas. `scars.py` generates the separate 2048 × 2048 injury and torn-clothing sheet.
5. `src/character.js` fits each cast member once and blends each face into its neckline. `src/outfitter.js` wraps equipment around the resulting torso. `src/distant.js` replaces very small disconnected clothing layers with continuous, skinned silhouettes. The original heads and headwear retain their own distance levels. `src/crowd.js` batches the performance presets and keeps the same joint palette and contact anchors.

Keep the joint order and bind positions in sync in the Python and JavaScript rigs.
