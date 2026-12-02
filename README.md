# Cinder Circuit — Sunset Harbour Grand Prix

[![Bounty](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![Rank](https://make.fun/badge/best-racing-game-20261202-2000/ujang201/cinder-circuit/rank.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![Reward](https://make.fun/badge/best-racing-game-20261202-2000/ujang201/cinder-circuit/reward.svg)](https://make.fun/c/best-racing-game-20261202-2000)

An original top-down 2D canvas racing game, built for the make.fun bounty
**[Make the best racing game](https://make.fun/c/best-racing-game-20261202-2000)**.

Race the harbour circuit at dusk: a sunset glow over the infield, dark water
around the track, shipping containers, cranes and dock lights as scenery.
You drive the ember-red open-wheeler against three rivals — Marina (teal),
Dock (gold) and Vesper (violet) — over 3 laps of a distinctive asymmetric
loop: a long start/finish straight with boost pads, a hairpin at the east end
and an S-curve across the north.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and open
http://localhost:8080). No network, no build step, no accounts.

| Key | Action |
| --- | --- |
| Arrow keys / WASD | Steer, accelerate, brake / reverse |
| Space | Handbrake (drift) |
| P | Pause |
| R | Restart race |
| M | Mute |

Mouse works on every menu: Start, How to play, Resume, Restart, Quit and the
pause button.

## The race

- **3 laps** around a recognisable harbour loop, with a chequered start/finish line.
- **Lap counter, speed in km/h, race position, best/last lap times** and a live
  **minimap** with a dot per car, always on screen.
- **Start lights** (3-2-1-GO) and a **results panel** with final positions and times.
- **Driving feel:** speed-scaled steering, drifting with tyre marks and smoke,
  gravel slowdown off the asphalt, boost pads on the main straight, and
  bumper-to-bumper collisions with rivals.
- **Rivals with character:** each AI driver follows the racing line with its own
  skill and jitter, brakes for corners, and rubber-bands gently so the field
  stays close for the whole race.
- **Sound:** WebAudio only — engine hum pitched with speed, skid noise,
  checkpoint chimes and a finish fanfare. No audio files.

## Files

- `game/` — the playable game: `index.html`, `style.css`, and `src/` split by
  job (`config`, `track`, `car`, `ai`, `audio`, `input`, `render`, `game`, `main`).
- `screenshots/` — four real renders of the game taken in desktop Chrome.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`.

## Built with

Vanilla JavaScript and canvas — no libraries, no vendored engine, everything
drawn and sounded by the game's own code.

---

Built for the make.fun bounty. Play more at https://make.fun/r/wfjv7kgb
