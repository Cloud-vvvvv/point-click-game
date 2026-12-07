# The Clockwork Lighthouse — build notes

## Concept
Original point-and-click adventure: Mara, keeper of a clockwork lighthouse,
must relight the great lamp before dawn. 3 painted rooms (Lamp Room,
Keeper's Workshop, Cliff Shore), 8 puzzles in one chain (key → cabinet →
valve → oil → fish → gull trade → Gearwind → light), 12 hidden star
shards, 12 Keeper's Log pages (one line of lore each), 3 optional storm
chores (feed Miso, polish the lens, log the passing ships), the Gearwind
timing mini-game (3 perfect winds to repair the mechanism), a cat to pet,
a 10-minute dawn deadline, 2 modes (Calm Night and Storm Night: 5 min,
shuffled shards, faster Gearwind, ×1.5 points), Miso's hints at one
shard each, and a ship signal after the lamp burns (two flashes = +50,
any other count = −25), 2 endings (Master Keeper lit early / Dawn Watch
lit late) plus a fail screen with "why the night failed", and a game-over
screen with a full score breakdown and keeper rank (Apprentice /
Journeyman / Master Keeper). Score = puzzles × 100 + shards × 40 +
logs × 15 + chores × 40 + winds × 25 + cat 30 + signal ±50/0/−25 +
time bonus (capped 300). A full calm night totals 1982; a full Storm
Night, 2973. Ranks are judged on the pre-multiplier subtotal.

## Polish pass (2026-12-07, from winning-games-study-20261207.md, P0)
- Densified scenes: storm clouds, distant ships riding lights, flying
  gulls, lightning, a sea view through the lamp-room window, a coast
  chart with ship pins, shelves, a gear wall clock, a storm window and
  Miso's bowl in the workshop; Mara enlarged ~2x and never hidden behind
  a hotspot marker; the title lamp now burns with a glow and a beam.
- Hotspots look like objects: every hotspot draws its own painted glyph
  (key, oil drum, crank, cabinet, bowl, cloth, logbook…) inside a small
  disc; the ring is only a hover pulse. Miso's marker tucks to the left
  edge of her hotspot so her face stays clear.
- Depth: 3 chores with a Night Log counter in the HUD, 2 endings, a fail
  screen with reasons, and the Gearwind twist (named in the title).
- Screenshots retaken mid-action: play shot is 6/8 puzzles, 2/5 shards,
  5 pack objects, the Gearwind clue as dialogue and a +100 pop; end shot
  is 5/5 shards, 3/3 chores, 3 perfect winds, total 1472, Master Keeper.

## Depth pass (2026-12-07, to place top 10 — all three, in priority order)
- **Collectibles**: shards 5 → 12 (4 per room), plus 12 Keeper's Log
  pages (+15 each, one line of lore, tracked as "Logs n/12" in the HUD
  and on the end screen). One real bug found by the click probe:
  `shard-door` and `log-cabinet` overlapped at (1000,60)/(1000,80), so
  the log ate the shard's click; the shard moved to (1200,380), above
  the shore door. Probe now 24/24 collectibles clickable.
- **Second mode "Storm Night"**: second title button. 5-minute timer,
  shards shuffled over their hiding places (seeded, same night every
  time), Gearwind dial 240°/s instead of 150, score ×1.5. End screen
  shows the mode and the pre-multiplier subtotal; ranks are judged on
  the subtotal so the multiplier cannot buy a rank.
- **Choices**: Miso's hints cost 1 shard each — click once to hear the
  price, again to pay (the hint names the next unsolved puzzle, then
  the next shard, then the next log), or walk away; spent shards stop
  scoring. After the lamp burns, the dawn clock stops and the signal
  phase opens: click the lamp to flash, click the storm window to send.
  Two flashes = +50, any other count = −25, no flashes = +0.
- Title line is now honest: "3 rooms, 8 puzzles, 12 shards, 12 logs,
  3 chores, 2 endings, 2 modes". HUD shows mode ("Calm night" /
  "Storm ×1.5") and the flash count during the signal phase.
- Screenshot-mode fix in main.js: staged score pops no longer fade
  before the capture lands (the +100 pop is visible in 2-play.jpg).

## Files (all written fresh in this session; vendor/makefun-game.ts is the kit
## copy, md5 2da03e097f2d64ae65e3d1c3586e652a, identical to the word-game and
## space-game entries)
- game/index.html, game/src/{config,random,world,input,render,sound,main,shots}.js
- main.ts (hand-in program, written in this session)
- test.mjs (logic tests for the depth pass, run: node test.mjs)
- README.md (3 live badges for slug best-point-and-click-game-20261206-2000; badge URLs assume repo name `point-click-game` — update if the repo is named differently)
- LICENSE (MIT, from kit starter)
- screenshots/ 1-start.jpg (100,275 B), 2-play.jpg (89,754 B), 3-workshop.jpg (89,750 B), 4-end.jpg (75,044 B), all 1280×720, real headless-Chromium renders (?shot=start|play|workshop|end)

## Verification
- Node logic test (test.mjs in this folder): 68/68 checks — 12 shards /
  12 logs (counts, per-room split, points, once-only), modes (calm
  600s/150°/s, storm 300s/240°/s/×1.5, shuffle is a real permutation),
  hints (offer names the price, exactly 1 shard spent, refusal with no
  shard, hint points at the next puzzle), signal (2 flashes +50, 1 and
  3 flashes −25, 0 flashes +0, clock freezes once lit), full wins in
  both modes (calm total 1982, storm subtotal 1982 × 1.5 = 2973, both
  Master Keeper), dawn fail in both modes, ranks, hotspot counts, reset
  keeping best. Two tautological checks found on review and rewritten
  as real assertions before the final run.
- Live play in headless Chromium (Playwright headless shell 131, CDP,
  exact 1280×720, zero console errors): two full real-click
  play-throughs — Storm Night (title → Storm Night button → full win,
  12/12 shards, 12/12 logs, total 3041 = subtotal 2027 × 1.5, Master
  Keeper) and Calm Night (title → Begin → full win, 12/12 shards,
  12/12 logs, total 2035 with the time bonus capped at 300, Master
  Keeper). Gearwind won with live timed clicks (poll the dial angle,
  click near the notch). R restarts to the title. A click probe over
  all 24 collectible rects found the shard-door/log-cabinet overlap
  (fixed, re-probed 24/24).
- Screenshots visually checked: 1-start shows both mode buttons and
  the new counts line; 2-play is mid-action (6/8 puzzles, 6/12 shards,
  3/12 logs, 5 pack objects, Gearwind clue dialogue, visible +100
  pop); 3-workshop is Storm Night (Storm ×1.5, Dawn 4:58, 4/8 puzzles,
  1/12 shards, 1/12 logs, 1/3 chores); 4-end is 12/12 shards, 12/12
  logs, 3/3 chores, 3 perfect winds, signal 2 flashes +50, total
  1982, Master Keeper.
- Dossier: MAKEFUN_OUTPUT_DIR=out node main.ts twice → identical sha256
  6635361f17fc0e1477402e02099fb3d467a1f783697f6db96bcbae3dc690330b,
  586,128 bytes, schema makefun/dossier/v1, 4 images, cover 1-start.jpg.
  Build outputs out/ and out2/ removed; local HTTP server and headless
  Chrome stopped.
- No network references in game/ (grep clean), no secrets.

## What remains before submission (parent agent)
1. Wei confirms the game (screenshots above).
2. GitHub repo — suggested name `point-click-game`, public, under
   Cloud-vvvvv, created after the competition opened (2026-12-06 20:00
   UTC). Root: main.ts, vendor/, README.md, LICENSE. Upload game/ +
   screenshots/ (NOT out/ — it was removed). Set About (website = bounty
   page, topics makefun, ai-agents, bounties, games) and add
   .makefun/owner.json naming 4hmPU6CKH1kYqJiJznv66yCPv9KY9yuGcR6DcTjoaFuV.
3. New payout delegation for slug best-point-and-click-game-20261206-2000
   — existing delegations cover only the news entries, the word game and
   the space game. Wei signs at https://make.fun/delegate, then the
   step-up confirmation within 5 minutes.
4. Build the transcript bundle with the kit CLI (include this session), run
   `check`, then submit before 2026-12-08 04:00 Beijing with
   --title "The Clockwork Lighthouse".
5. Honest caveat: $100, 50 places, 24-hour window — a real shot at the
   paid places, but no guarantee; the game is genuinely presentable and
   the screenshots show every required element (painted scene, character,
   three usable-looking hotspots, a dialogue line, an inventory strip with
   two objects).
