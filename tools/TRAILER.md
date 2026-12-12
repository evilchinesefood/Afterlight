# Afterlight · The Last Broadcast

The feature trailer runs for 36 seconds. Its staged scenes use the Three.js game, with the gameplay HUD hidden and the actual crafting and story interfaces preserved. The opening compresses the afternoon and evening into four seconds. Capture uses a fixed 60 Hz simulation with 30 rendered frames per second. The movie is separate from performance testing.

## Sound and image credits

- The original score “Channel 08” was synthesized in score.py for this trailer. Its instruments, percussion, radio effects and reverberation use no third-party recordings.
- The production Web Audio engine supplies the ambient sound, interactions, infected voices and combat effects. The custom trailer mix adds synthesized weather, truck, radio, paper and equipment sounds.
- The title graphics, timing and effects were created for Afterlight. The scenes, models, voices and fonts are covered by the game's asset register in public/ASSETS.txt.

## Rebuild

Use the 1.6 source with its npm dependencies, Chromium, FFmpeg, Python, NumPy and SciPy. From the project directory, start the Vite development server with `npm run dev -- --port 3011`. In a second terminal, run the following commands. On an X11 desktop set `MESA=1` to use the installed OpenGL renderer. Without that setting the Playwright harness uses headless Chromium.

```sh
export GAME_URL=http://127.0.0.1:3011/
node tools/campaign.mjs
node tools/trailer-titles.mjs
python tools/score.py /tmp/afterlight-score.wav
node tools/trailer-mix.mjs
node tools/trailer.mjs
```

The capture and title passes write intermediate frames to /tmp/campaign and /tmp/camp-overlay. The final film is saved in the parent directory as Afterlight-The-Last-Broadcast.mp4.
