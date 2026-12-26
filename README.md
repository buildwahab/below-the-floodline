# Below the Floodline

[**Play in your browser**](https://below-the-floodline.vercel.app/) · [Controls](#controls) · [How it was made](docs/production.md)

A short first-person escape from North Quay, a fictional underground station. Wade through the abandoned train, restore drainage and find the upper concourse. One route, one hydraulic puzzle, two automatic checkpoints and a replayable finish.

![The view from the entrance to North Quay](art/cover.webp)

## Play locally

Clone this repository or extract the source ZIP. **The complete game is in `dist/index.html`**. The file contains its own geometry code, textures, shaders, interface and sound effects. It makes no external asset requests.

For a consistent local origin, run the included loopback server from the extracted folder with Node.js 20 or newer. On Windows, use **Extract All**, open the folder containing this README and choose **Open in Terminal**.

```sh
node tools/serve.mjs
```

Open [the game on this computer](http://127.0.0.1:3000/). No package installation is needed to serve the prebuilt file. Stop the server with Ctrl+C. If port 3000 is occupied, run `node tools/serve.mjs --port 5050` and open [the alternate local address](http://127.0.0.1:5050/).

A machine with Python 3 can also serve the prebuilt game.

```sh
python -m http.server 3000 --bind 127.0.0.1 --directory dist
```

Use a current WebGL 2 browser with hardware acceleration. The local HTTP server gives checkpoints a consistent origin across visits. Some browsers restrict direct file access.

Select **Enter station**. Move past the nose of the train, then turn left through its first open door. Follow the yellow signs, look for the second open doorway and operate the pump on the other side of the barrier. Once the water recedes, climb to Exit B and pass between the illuminated turnstiles.

## Controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Walk or wade | W A S D | Left stick |
| Run | Hold Shift while moving | Walk with the stick |
| Look | Mouse, drag on the view, or arrow keys | Drag on the right |
| Jump | Space | Jump |
| Operate pump | E while facing the cabinet | Use |
| Turn a pipe | Left click, or select with arrows and press E | Tap the pipe |
| Turn in reverse | Right click, Q, or Shift+E | Tap three times |
| Close pump | Back, Escape, P or Backspace | Back |
| Flashlight | F | Lamp icon |
| Pause or resume | P or Escape | Pause icon and Resume |
| Return to checkpoint | R | Checkpoint in pause menu |
| Toggle effects sound | M | Sound effects in pause menu |
| Toggle HUD | H | Desktop shortcut only |

Click in the game if the pointer is free. Dragging and the arrow keys work in browsers that deny pointer lock. Landscape orientation gives touch controls more room. The title's **Controls** menu and the pause menu offer look sensitivity, reduced motion, sound and graphics settings.

**Pump tip** — The supply enters at the lower left and exits at the upper right. Each elbow turns one quarter at a time. A turquoise line shows the pressurised section. The yellow ring marks the selected valve. [Full solution and route](docs/route.md) contain spoilers.

The game saves on crossing the train and on starting the pump. Continue restores the latest saved stage, time and turn count on the same browser origin. Reaching the harbor or selecting New game clears the checkpoint. Storage-blocked sessions keep an in-memory checkpoint until the page closes.

## Graphics and sound

Adaptive starts with a screen-size budget and changes internal resolution as frame times change. Performance reduces the reflection resolution and some lighting and water work. Balanced and High use fixed pixel budgets. Start with Adaptive on a laptop. Use High for a full-resolution screenshot on a suitable GPU.

Sound effects are synthesized locally after entry. The station has water, machinery, footsteps and switch sounds. There is no music. Recording mode creates no audio graph.

## Source and credits

The game, North Quay station, train, signs, shaders, procedural materials and synthesized sound effects were created for this project. The [production notes](docs/production.md) explain how the geometry, lighting and textures were made. The renderer uses [Three.js](https://threejs.org/) under its [MIT license](docs/THREE-LICENSE.txt). The build uses esbuild and the browser tests use Playwright Core.

## Rebuild and verify

From the project root, use a current Node.js 20+ release and npm. The static hosting configuration serves the checked-in `dist` directory. Run the build after making changes to the game and commit the updated HTML with the source.

```sh
npm ci
npm run build
npm test
npm start
```

The lockfile pins Three.js, esbuild and Playwright Core. Dependencies are excluded from the archive. The initial clean install needs access to the npm registry or a populated local npm cache. Normal builds bundle the checked-in art, including the lighting maps. No separate art software is required to play or rebuild.

For the browser regression suite, use a locally installed Chromium or Chrome. Set `CHROME` to the full executable path if automatic discovery misses your installation.

```sh
npm run check
npm run check:live
npm run check:route
npm run check:layout
npm run check:audio
npm run check:recovery
```

Run `npm run check:live` with the game already running in a separate terminal. Set `CHECK_TOUCH=1` for an emulated first tap. The other browser checks can start a temporary server automatically.

See [test notes](docs/testing.md), [local recording and verification](docs/capture.md) and [source, art and licensing](docs/production.md).
