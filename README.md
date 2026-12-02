# NIGHTFALL DRAG — photoreal 1/4-mile night drag: 12 rivals, 5 gears, HOLESHOT, 3 credits

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/irwan11795/makefun-best-arcade-game-20261201-2000-v2/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/irwan11795/makefun-best-arcade-game-20261201-2000-v2/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

You are a night racer on a floodlit quarter-mile strip. Beat twelve named
rivals one by one — ROOKIE RAY's 14.80 s hatch up to GHOST KING's 9.80 s
black muscle car — and master the launch: the **HOLESHOT**.

## The one rule

Three amber lamps, then green. Hit **SPACE** on green. React in **0.15–0.30 s**
and it is a HOLESHOT: **+500 points and a full NITRO tank**. Faster than
0.10 s and you jumped the light — RED LIGHT foul, round lost.

## How to play

- **SPACE** — stage, then launch on green
- **↑ / SHIFT** — shift up a gear. Shift at **7400–8800 rpm** for PERFECT
  (+150, +15% NITRO); 6000–7399 is GOOD (+50); anywhere else is SLOW (+0).
  Redline is 9000 — the limiter cuts power.
- **N** — burn NITRO (×1.8 acceleration, ×1.25 top speed). Filled by perfect
  shifts and by the HOLESHOT.
- **P** — pause · **R** — restart the night

Win a round (+2000) and the next, quicker rival rolls up. Lose a round and
you lose one of 3 credits. Zero credits ends the night with a FINAL SCORE,
your best reaction, perfect-shift count, top speed and the standings.

## Scoring

HOLESHOT +500 · perfect shift +150 · good shift +50 · round win +2000 ·
top speed 270+ km/h +300 · first nitro burn +200.

## Screenshots

Four staged renders of the game itself (`?shot=cover|launch|finish|over&seed=1`):

1. `1-cover.jpg` — ROUND 7 vs VIPER VERA, 310 m, gear 4, 243 km/h, PERFECT ×3, NITRO BURNING
2. `2-launch.jpg` — ROUND 1 vs ROOKIE RAY, green light, HOLESHOT 0.18 s +500
3. `3-finish.jpg` — ROUND 12 vs GHOST KING, photo finish, P1 by 0.04 s, WIN +2000
4. `4-gameover.jpg` — NIGHT CHAMPION, FINAL SCORE 18,400, wins 9/12

## Run it

```sh
node serve.ts        # game/ on http://localhost:8080
```

No build step, no network: plain static files under `game/`, procedural
WebAudio sounds, photorealistic backdrops under `game/assets/`.

## Layout

```
game/
  index.html            — canvas + HUD mount, loads src/main.js (module)
  src/
    config.js           — tuning, palette, the 12 rivals, gears, scoring
    random.js           — seeded RNG (mulberry32)
    input.js            — keyboard: launch, shift, nitro, pause, restart
    audio.js            — procedural WebAudio sounds + engine hum
    rivals.js           — rival data + deterministic AI (ET profiles)
    world.js            — rules + state: tree, gears, nitro, score, credits
    particles.js        — nitro flames, tyre smoke, screen shake
    render.js           — draws only: photo, tree, gauge, HUD panels
    shots.js            — deterministic ?shot= staging
    main.js             — boot, game loop, wiring, shot mode
  assets/               — launch.jpg, midrace.jpg, finish.jpg, night.jpg
  shots.json            — the four staged shots
```

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` + `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`,
unchanged from the kit).

MIT licensed. Original game, art, sounds and names.

---

<sub>Entered on [make.fun](https://make.fun/?ref=2wht1jqa&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
