# Swivel GP

Office chair racing in the browser: Grand Prix, Quick Race, Time Trial, 2-player split-screen and online rooms (up to 8).

## Put it online with GitHub Pages
1. Create a public repository and upload every file in this folder to it (keep them at the top level).
2. In the repository: Settings → Pages → Source "Deploy from a branch", branch `main`, folder `/ (root)` → Save.
3. After a minute the game is at `https://<your-username>.github.io/<repository-name>/`.

## The cast
Fourteen drivers, each with one perk, each a 3D character from the model kit (as_drv_<id>.glb for High graphics, as_drv_<id>_lo.glb for Low; k.js is the kit adapter, cast.js decides what to load). Models are fetched on demand: a race loads only the drivers on the grid. If a model file is missing the game falls back to a simpler built-in character for that driver, so the game never depends on them. To update the characters, replace the as_drv_*.glb files and k.js with the new export.

## Playing online
Main menu → Online → pick driver and chair → Create a new room. Send friends the link and the four-letter code; they choose Online, type the code and press Join. The host's tab must stay open.

Online rooms connect browsers directly (WebRTC, via the free public PeerJS service). Some school, office and mobile networks block that.

## How to play
Race an office chair around eight tracks in two cups. Hold the gas, steer, and drift through corners: a longer drift gives a bigger boost (blue, then orange, then pink). Pick up item boxes and use them on rivals. Tap the trick key in the air off ramps for a landing boost. Finishing races earns coins and XP, which unlock chairs, drivers, tracks and Cup 2. The "First day at the office" tutorial is on the main menu.

## Controls (defaults, all rebindable in Options > Controls)
- Player 1: W A S D to drive, Space to drift, E to use an item, H to honk.
- Player 2 (split-screen): arrow keys, Right Shift to drift, Enter to use an item, M to honk.
- Gamepad: left stick steers, right trigger or A is gas, left trigger brakes, right bumper or X drifts, B, Y or left bumper uses an item (a swapped layout is in Options). Touch: on-screen wheel and buttons.
- R (Backslash for player 2) resets your chair to the track, Esc or P pauses.

## Play with friends
Online: one person picks Online, creates a room and shares the link or the four-letter code. Everyone else types the code and presses Join. The host chooses the cup or track, laps, class, items and CPU fill; everyone presses Ready. After a race the host can start the next track or a rematch. If you reload the page, Online offers to rejoin the same room. Same screen: choose 2 Players.

## Browsers
Current Chrome, Edge, Firefox and Safari (desktop and phone). Chrome or Edge give the best frame rate. A phone needs landscape or portrait with the touch controls shown.

## Troubleshooting
- Online will not connect: some school, office and mobile networks block WebRTC. Try another network or a phone hotspot. Make sure everyone uses the same game link.
- Low frame rate: Options > Graphics > Low (also loads the smaller character models), and Options > Name tags off.
- No sound: tap or press a key once (browsers block audio until you do), then check Options volumes.
- Wrong keys or a stuck binding: Options > Controls > Reset to defaults.
- Saves live in this browser. Clearing site data erases them.
