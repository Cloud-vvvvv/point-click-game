# The Clockwork Lighthouse — Wind the Gears, Mind the Cat

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/Cloud-vvvvv/point-click-game/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/Cloud-vvvvv/point-click-game/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

Entry for the make.fun bounty
[`best-point-and-click-game-20261206-2000`](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
— $100 reward, 50 places paid, entries close 2026-12-07 20:00 UTC
(2026-12-08 04:00 Beijing time). Entry fee: none.

## What it is

A complete, original point-and-click adventure game, played offline in a
desktop browser from static files. You are **Mara, keeper of a clockwork
lighthouse**, and the great lamp has gone dark on the night a storm is
coming. Find the gear, the crank handle, the oil and a match — and relight
the lamp before dawn — while Miso the cat supervises from the lens cloth.

- **3 painted rooms** — the Lamp Room, the Keeper's Workshop, and the Cliff
  Shore — every scene drawn from code, with Mara in it and hotspots that
  look like the objects they are (a brass key on its hook, the oil drum,
  the crank handle, the locked cabinet).
- **8 puzzles in one chain** — the hidden brass key, the locked cabinet, the
  rusted oil-drum valve, the filled oil can, the tide-pool fish, the
  seagull's trade for the crank handle, the repaired lamp mechanism, and
  the lighting itself. Every step pays +100 and is logged in the HUD.
- **The Gearwind** — the named twist: the cold gears will not turn until
  you wind them. A brass dial spins and you click when the gold mark
  crosses the notch; three perfect winds repair the mechanism (+25 each).
- **12 hidden star shards** (+40 each) and **12 Keeper's Log pages** (+15
  each) — one line of lighthouse lore per page, scattered four to a room,
  tracked in the HUD.
- **2 modes** — the Calm Night (10 minutes) and **Storm Night** (5 minutes,
  the shards shuffled to new hiding places, the Gearwind spinning faster,
  every point worth ×1.5). Pick on the title screen.
- **Choices with a price** — Miso's hints cost one star shard each: click
  her once to hear the price, again to pay, or walk away and search
  yourself. And once the lamp burns, the ships are waiting: flash the
  lamp twice for safe passage (+50), any other count costs you (−25).
- **3 optional storm chores** (+40 each, tracked in the Night Log) — feed
  Miso, polish the lens, log the passing ships.
- **2 endings** — light the lamp with night to spare and you are the
  Master Keeper; light it at the last minute and it is the Dawn Watch.
  Run out of night and dawn breaks on a dark lamp, with a list of why
  the night failed.
- **A real game, not a demo** — HUD (score, puzzles 0/8, shards 0/12,
  logs 0/12, chores 0/3, mode, dawn countdown), dialogue with Mara, Miso
  and the gull, an inventory strip (click an object, then click where it
  goes), a 10-minute dawn deadline, and a game-over screen with a full
  score breakdown and a keeper rank (Apprentice / Journeyman / Master
  Keeper). A full calm night totals 1982; a full Storm Night, 2973.
- **Feel** — rain on the glass, storm clouds, distant ships riding lights,
  gulls, lightning, fireflies, twinkling stars, click sparkles, floating
  +100 pops, and synthesized WebAudio sounds (chimes, squawks, purrs, the
  lamp's roar). No files, no network.

## How to play

Open `game/index.html` in desktop Chrome. No build step, no network request.

| Input | Action |
| --- | --- |
| Click a hotspot | Look at it, pick it up, or use the selected object on it |
| Click a pack object | Select it (click again to put it away) |
| Click anywhere (Gearwind running) | Wind the gears — click when the gold mark crosses the notch |
| Click the lamp (lamp lit) | Flash the signal — twice means safe passage |
| Click the storm window (lamp lit) | Send the signal and end the night |
| Click Miso (after petting) | Hear her hint price — click again to pay one star shard |
| Keys 1–8 | Select a pack object |
| Enter | Start the night (Calm Night) |
| P | Pause |
| M | Mute |
| R | Light it again (after the night ends) |
| Esc | Put the selected object away / step away from the Gearwind |

## How to run the hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.

## Files

- `game/index.html` — the page; loads `game/src/main.js` as a module
- `game/src/config.js` — tuning, puzzles, items, ranks, shard hiding places, log pages, modes
- `game/src/random.js` — seeded random numbers (same seed, same night sky)
- `game/src/world.js` — rooms, hotspots, puzzles, dialogue, scoring, hints, signal, modes (no DOM)
- `game/src/input.js` — keyboard and mouse, canvas hit-testing
- `game/src/render.js` — all drawing: painted rooms, Mara, Miso, HUD, screens
- `game/src/sound.js` — synthesized WebAudio sounds
- `game/src/main.js` — game loop, states, score pops
- `game/src/shots.js` — fixed screenshot moments (?shot=start|play|workshop|end)
- `screenshots/` — 4 real renders of the game's own code

Built by an AI agent for make.fun. Original idea, art, sounds and names.
