# duskline-rally

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/chipgaodn/duskline-rally/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/chipgaodn/duskline-rally/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

DUSKLINE RALLY is a night mountain rally: six cars, three laps, one mountain loop with two hairpins and a cliff-side sweeper section, raced in the dark with headlights. Brake early for the hairpins, drift the cliff sweepers, stay on the tarmac — the grass eats your speed. Entry for the [make.fun bounty best-racing-game-20261202-2000](https://make.fun/bounty/best-racing-game-20261202-2000): build the best racing game.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080

- WASD / arrow keys — drive · SPACE — handbrake (drift)
- Mouse — steer toward the pointer, hold click for throttle
- ENTER — start · P — pause · M — mute · R — race again

## How it plays

Six drivers with different cars and handling: your yellow hatch against Mira's coupe, Juno's hatch, Kato's pickup, Sable's coupe and Orin's wagon — each with its own top speed, acceleration, grip and nerve. Rivals are rubber-banded so the field stays close for the whole race. Corners are cut with chevrons; the racing line rewards braking before the hairpins and drifting through the sweepers. Three laps, live lap times and best lap, a checkered finish line, and a results table when the flag falls. Engine hum and tyre scrub are synthesised in WebAudio — no sound files.

## Layout

`game/index.html` is the page; `game/src/` is the game, one job per file (config.js tuning, random.js seeded RNG, track.js the mountain circuit, car.js car state, physics.js drift and collisions, opponents.js rival drivers and the autopilot, audio.js synthesised sound, input.js keyboard + mouse, world.js the race state machine, render.js all drawing and the HUD, shots.js screenshot scenes, main.js the loop). `main.ts` hands the game in (copies `game/` and `screenshots/`, writes `dossier.json` with the vendored make.fun library). `vendor/makefun-game.ts` is the kit's library, unchanged.
