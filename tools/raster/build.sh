#!/bin/sh
# Run from the repository root. Reproducible with Zig 0.14.1.
set -eu
"${ZIG:-zig}" cc --target=wasm32-freestanding -nostdlib -O3 -s \
  -mnontrapping-fptoint -msign-ext -msimd128 -mbulk-memory -flto -ffast-math \
  -Wl,--no-entry -Wl,--initial-memory=268435456 -Wl,--export=__heap_base \
  -o public/assist.wasm tools/raster/assist.c
chmod 644 public/assist.wasm
