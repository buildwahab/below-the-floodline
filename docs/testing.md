# Verification guide

## Test environment

Linux with four virtual CPU cores, Chromium 156.0.8078.79 in headless mode, SwiftShader WebGL 2, Node 24.22.3, npm 11.19.1 and FFmpeg 7.1.5 with libx264. The initial runtime check used a fresh browser context and the ordinary root URL. The controlled-clock tests are separate.

The target is a desktop WebGL 2 browser with hardware acceleration. This environment has no physical RTX 3050 or phone. Touch checks use Chromium emulation. The silent MP4 is a deterministic recording of real interactions. Its frame rate is independent of the test machine's speed.

## Tested build

The single-file game is 7,031,685 bytes. Its SHA-256 is `44d108fa397a2aaf1469a3beb1fa5efd172ef4409c300b356b1a0b867da71dd5`. The capture script stores this value in `take.json` so a local recording can be matched to the build.

- All 19 simulation tests passed, including walks through the escape route at 30, 60 and 144 Hz and a mixed sequence of frame intervals. Those rates describe the tests' simulated clocks.
- A fresh desktop session opened the regular URL, accepted the first click, acquired mouse lock and resumed after pause. A separate fresh session at 844×390 CSS pixels and 2× device pixel ratio entered with a tap, exercised the movement stick, lamp, jump, pause and resume.
- The desktop control test reached both automatic checkpoints. After reloading, Continue restored the solved state, elapsed time and turn count. The run then reached the harbor, cleared the save and accepted Play again.
- Emulated touch controls completed the same level. After replay, the left thumb maintained movement while the right thumb jumped, toggled the lamp and turned the camera in separate checks. The input test awaits the browser's pointer event before stepping the simulation because touch moves can arrive on the next display frame.
- The ordinary game URL accepted the keyboard route with pointer lock, opened the gate after nine turns, cleared the saved checkpoint on exit and started a fresh replay. The same route passed with a mouse drag for the opening turn and pointer lock denied throughout. Each session used one HTTP request.
- Portrait and landscape layouts kept the title, controls, pump and finish on screen. Audio measurement found silence before entry, on mute and during pause. The recovery checks passed with local storage denied, a lower-precision color buffer and simulated loss and restoration of the graphics context.
- Re-exporting the static meshes and light list reproduced the bake inputs byte for byte. Regenerating the ten procedural surface maps and re-encoding the two light atlases from the high-sample bake reproduced all twelve files exactly in the authoring environment.

## Commands

Run from the project root after `npm ci` and `npm run build`. Set `CHROME` if needed. For headless software WebGL, use `FLOODLINE_SWIFTSHADER=1`. Each interactive test writes its evidence under `test-results/` unless `RESULTS` is set.

| Command | Coverage |
| --- | --- |
| `npm test` | Input-independent movement, collision, wading, jumping, drainage, checkpoint state, adaptive resolution, exhaustive puzzle uniqueness and continuous route |
| `npm run check:live` | Fresh ordinary page, first click, pointer lock status, movement input, light toggle, pause and resume. Set `CHECK_TOUCH=1` to use the normal URL with a 2× pixel-ratio touch screen in landscape emulation |
| `npm run check` | Actual browser keyboard, drag, clicks and emulated touch input from start to replay |
| `npm run check:route` | The normal URL with browser frame timestamps controlled externally, keyboard movement through the complete level, HUD assertions, storage and replay. Set `CHECK_DRAG=1` to simulate denied pointer lock and make the opening turn with a mouse drag |
| `npm run check:layout` | Portrait title, settings, controls, pump interaction, orientation changes and result |
| `npm run check:audio` | Silence before enter, signal after entry and silence on mute or pause |
| `npm run check:recovery` | Simulated unavailable WebGL 2, blocked browser storage, unsigned-byte color buffers, WebGL context loss and restoration |
| `npm run capture` | Browser replay, simulation state comparisons, PNG sequence, silent encode and stream verification |

Run `npm start` in a separate terminal before `npm run check:live`, which checks the same local address used for normal play. The other browser commands default to isolated loopback test servers. `GAME_URL` can select an already-running local instance. The optional `CHECK_RELOAD=1` setting adds a reload and resume check to the desktop route. `CHECK_IMAGES=0` skips routine screenshots and `CHECK_ONLY=touch` or `CHECK_ONLY=desktop` runs one route.

The test-clock endpoint is `/?qa=1`. Its only purpose is repeatable inspection, testing and recording. The game at `/` advances on requestAnimationFrame. Test-clock calls in the route use exactly the same game movement, collision, water and puzzle simulation. The default browser launch enables neither time control nor any server-side service.

## Known limits

- A managed browser policy blocked direct `file://` navigation in the test environment. Use the loopback server in the README for the verified launch path.
- Software rendering can be slow. Its frame timings describe the CPU test environment only.
- The interface is English. A keyboard and mouse provide the most precise movement. Touch movement and the complete escape route were exercised in mobile emulation.
