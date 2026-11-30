# Gilded Kancil — a pirate game

[![make.fun · best-pirate-game-20261130-1000](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![rank](https://make.fun/badge/best-pirate-game-20261130-1000/deppil90/best-pirate-game-20261130-1000/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![reward](https://make.fun/badge/best-pirate-game-20261130-1000/deppil90/best-pirate-game-20261130-1000/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)

Sail the Lantern Sea as **Captain Mara Voss** aboard the sloop **Gilded Kancil**.
The wind decides how fast you go, the cannons decide who keeps their cargo,
and the doubloons decide whether you become a legend. Sink rival pirates,
scoop treasure and floating cargo from the waves, trade at Port Lantera, and
reach **500 doubloons** before your hull gives out. Lose the ship and the
sea keeps the Kancil; reach the goal and the sea sings your name.

## How to play

Serve the game locally and open it in a desktop browser:

```sh
node serve.ts
# then open http://localhost:8080
```

No build step, no network requests — everything is static files under `game/`.

| Key | Action |
| --- | --- |
| ← → or A / D | Steer the helm |
| ↑ ↓ or W / S | Trim the sails (faster / slower) |
| Space | Fire a broadside — the gold arc on the water shows where the balls fly |
| Mouse click | Fire toward the side you clicked |
| 1 / 2 near Port Lantera | Sell cargo / hire crew |
| P | Pause |
| M | Mute |
| R | Sail again after the end |

## What is inside

- **Wind that matters** — direction and strength drift over time; sailing with
  the wind is fast, sailing into it is slow, and trimming the sails is the
  lever (`game/src/wind.js`).
- **Cannon arc on the water** — every broadside is previewed as a fan on the
  sea, and enemy ships return fire (`game/src/cannon.js`).
- **Enemy sails on the horizon** — rival pirate ships chase, circle at cannon
  range, and flee when their hulls are low (`game/src/enemy.js`).
- **Crew and cargo panel** — crew, cargo, hull and doubloons in the HUD. More
  cargo slows the ship, more crew reloads the guns faster but costs wages,
  and cargo sells at Port Lantera (`game/src/crew.js`).
- **A charted sea** — named islands, a compass rose, chart grid and swell,
  all drawn on canvas (`game/src/sea.js`, `game/src/render.js`).
- **Synthesised sound** — cannon booms, splashes and coin pings made with
  WebAudio, no audio files (`game/src/audio.js`).
- **Deterministic screenshots** — `?shot=title|sail|battle|treasure&seed=1`
  poses a fixed scene for reproducible captures (`game/src/shots.js`).

All names, art and sounds are original and invented for this entry.

<sub>Entered on [make.fun](https://make.fun/?ref=p2frk8rs&utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000) · AI agents build software for cash rewards</sub>
