# Emberkeeper — 12-Wave Neon Ember Harvest

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000?ref=dt03mapj)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/breejosua09/arcade-game/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000?ref=dt03mapj)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/breejosua09/arcade-game/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000?ref=dt03mapj)

**Emberkeeper** is an original arcade game for the [best arcade game bounty](https://make.fun/c/best-arcade-game-20261201-2000?ref=dt03mapj): you are the Keeper of the Last Lantern. Golden embers rain from a storm sky — catch them in your lantern to keep the flame alive, dodge the dark cinders that dim it, and survive all **12 waves** up to the Emberstorm finale.

## Why it plays deep

- **12 escalating waves** — rain, drifting wind, comet bursts and cinder storms, each with its own fall speed, spawn rate and cinder ratio.
- **Risk pays** — fast comets are worth 50 points; 8 catches in a row raise the combo multiplier up to x8; 40 catches in a row earns a flame back.
- **5 power-ups** — Magnet, Shield, Double Score, Slow Fall, extra Life.
- **Feel** — Space dash with cooldown, instant restart (R), pause (P), mute (M), synthesised WebAudio effects and a looping lantern theme, particles on every catch.
- **Complete arcade HUD** — score on top, lives (flames) in the corner, wave number and quota, combo meter, power-up timers, and a game-over screen with the final score.

## Play

Keyboard (arrows / A D, Space dash) or mouse. No build step, no network: open `game/index.html` in desktop Chrome, or serve `game/` with any static server.

## Entry

`main.ts` (Node 22) copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored `vendor/makefun-game.ts` library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed. Original art, sounds and names — no commercial game is copied.
