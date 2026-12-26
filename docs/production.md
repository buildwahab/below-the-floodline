# Source and asset notes

## Scene and interaction

North Quay, Tideline, the Breakwater line and the setting are fictional. The station is a compact continuous 3D environment measured in metres. The train crosses a physical barrier. The player must use two open doors, clear an overturned service cart, connect the hydraulic return and pass the upper turnstiles.

- `src/game.js` contains the movement, collision, water level, puzzle and checkpoint simulation. Time steps are subdivided to at most 1/90 second.
- `src/controller.js` maps keyboard, mouse, pointer lock, drag and touch input. Settings and checkpoints use the browser's local storage when available.
- `src/station.js`, `train.js`, `belongings.js`, `concourse.js` and `harbor.js` construct the architecture and props. `geo.js` batches procedural shapes and `unwrap.js` assigns atlas coordinates.
- `src/signs.js` draws the maps, safety signs, ferry and lighthouse illustrations, decals and gauges into canvas atlases. The title lettering is an original SVG path in `src/index.html`.
- `src/pump.js` animates the valves, pressure needles, beacons and shutter. `torch.js` builds the camera-space inspection lamp, switches, charge lights and glove.
- `src/render.js` renders a reflected perspective view clipped at the waterline and a depth pass from the flashlight. The water shader uses depth to combine refraction, ripples, the reflected view and the receding surface. HDR targets are used where supported. A final pass adds bloom, edge smoothing and tone mapping.
- `src/effects.js` supplies floating debris, leaks and ballistic spray. `src/sound.js` uses local Web Audio noise, filters and a synthesized room response. All effects can be muted.

## Art provenance

All scene meshes, procedural surface maps, custom shaders, graphics, puzzle design and nonmusical sounds were created for this project. No stock model, photograph, environment map, commercial font file, audio recording or song is included. The installed system supplies ordinary interface fonts. `art/cover.webp` is an export of the WebGL title view and appears only during startup.

Three.js 0.188.0 and its bundled geometry utilities provide the rendering framework. The Three.js MIT license is included in `docs/THREE-LICENSE.txt` and the generated HTML. esbuild 0.28.2 is a build-time tool. Playwright Core 1.66.1 is used to drive tests and capture. Browser binaries and FFmpeg are not shipped.

## Inspecting a scene during development

`npm run dev` builds an unminified copy and serves it locally. For a build without a server, run `node tools/build.mjs --dev`. The optional `tools/snap.mjs` inspector can position a diagnostic camera in that build to check geometry or lighting. These controls are compiled out of the release HTML. Run `npm run build` to restore the release before recording. The [gameplay recorder](capture.md) requires the release build and drives the player through the station.

## Regenerating the procedural art

These steps are optional. The standard build consumes the generated WebP files that ship in `art/`. Use a working copy before changing the geometry or regenerating maps.

The surface generator uses Python 3 with NumPy 2.3.5, SciPy 1.17.0 and Pillow 13.0.0 in the authoring environment.

```sh
python3 tools/materials.py
```

A static geometry edit may change the atlas layout. Rebuild the lighting after moving, adding or deleting station parts. The optional baker runs under Bash with Node, a C++17 compiler, OpenMP and Python with Pillow. A Linux shell or WSL with g++ works for this stage.

```sh
bash tools/bake/rebuild.sh bake-work 6 14 1
npm run build
```

The arguments select a temporary work folder, direct-light samples, single-bounce indirect samples and the denoising radius in texels. The quick pass above is for iteration. The shipped maps used `bash tools/bake/rebuild.sh bake-work 64 144 1`. That pass covers 7,298,111 texels across 15,082 charts in each 4096×3072 atlas.

`tools/bake/export.mjs` exports the same station geometry that the browser constructs. `bake.cpp` builds a bounding-volume hierarchy, estimates direct and indirect light and writes response data. `pack.py` encodes the maps. Bake work files and compiler outputs are excluded from the release.

After substantial visual changes, regenerate the title loading image from the actual browser game and build again.

```sh
npm run build
npm run cover
npm run build
```

On a system without GPU access, set the environment variable `FLOODLINE_SWIFTSHADER=1` before running local browser tools. Depending on browser, fonts and driver, exact pixels can vary. The standard build is reproducible from the checked-in maps and dependency lockfile.
