# Recording real gameplay

## One-command capture

Use a local Chrome or Chromium installation, Node.js 20+, npm, FFmpeg with libx264 and ffprobe. Both FFmpeg tools should be on PATH. The capture tool uses Playwright Core and discovers common browser locations. Set `CHROME` if your browser lives elsewhere.

```sh
npm ci
npm run build
npm run capture
```

The default run exports a silent 1920×1080 H.264 video in `capture/Below-the-Floodline.mp4` at 30 fps. Allow several gigabytes of free space for the lossless frames, more if keeping multiple takes. The recorder also writes `capture/take.json` with the controls and events, `capture/frames/` with numbered PNGs, and `capture/video.json` with the ffprobe report.

## What the recorder does

The full recording checks for FFmpeg, libx264 and ffprobe before rendering. A fresh browser context loads the packaged game through a temporary loopback server. The script compares the page response byte for byte with `dist/index.html`, records its SHA-256 in `take.json` and clicks Enter station on the title screen. `tools/route.mjs` steers with local movement axes, running, look deltas, a jump, use, individual valve rotations and a flashlight toggle in daylight. It checks that these inputs solve the puzzle and cross the exit.

For each of 720 frames `tools/capture.mjs` advances the same game by 1/30 second. It checks the player's position, viewing angles, foot height, mode, checkpoint, pipe turns, water level and gate opening against the simulated route. The rendered browser page includes the ordinary interface. The recorder rejects development builds. There are no position overrides, forced puzzle states, camera teleports, frame interpolation or inserted stills. The 24-second playthrough is deterministic. The file's playback rate does not measure the graphics speed of the capture computer.

## Local alternatives and recovery

Run a few sample frames first.

```sh
npm run capture -- --out samples --width 960 --step 30
```

For the supplied 1920×1080 still, the recorder pressed the game's H shortcut and saved the live browser view as a PNG. This command produces the same composition in `stills/frames/00031.png`. Frame numbers start at zero. Browser fonts and GPU drivers can affect the exact pixels.

```sh
npm run capture -- --out stills --hide-hud --frames 31
```

Supply more comma-separated indices to sample other parts of the route, for example `--frames 31,165,287,420,640`. The pump instructions and finish remain visible independently of the gameplay HUD.

Resume a partial recording with the same build and options. The script replays every input, verifies game state and skips PNGs already written. Use a fresh output folder after a source or build change.

```sh
npm run capture -- --resume
npm run capture -- --resume --encode-only
```

Use `--no-encode` if only the frames are needed. For a browser without GPU access, `--software` requests Chromium's software WebGL renderer in a temporary headless session for this local game. That path can take several seconds per frame. For a smaller full rehearsal, use `--out rehearsal --width 960`.

A manual encode from the default PNG sequence can also be run after the frames are complete.

```sh
ffmpeg -framerate 30 -start_number 0 -i "capture/frames/%05d.png" -an -vf "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p" -c:v libx264 -preset slow -crf 15 -maxrate 19M -bufsize 5M -g 60 -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart "capture/manual-encode.mp4"
node tools/video-check.mjs "capture/manual-encode.mp4"
```

For a human-operated take, open the normal root URL without a query, press M to mute, and use the operating system's capture tool with its microphone and system audio disabled. Hide the HUD with H if desired.
