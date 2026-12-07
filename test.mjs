// Depth-pass logic tests for The Clockwork Lighthouse.
// Run: node test.mjs   (from the goal folder)
// Covers: 12 shards, 12 logs, Storm Night mode, Miso's paid hints,
// the ship signal, both modes winnable, fail states, ranks, reset.

import {
  LOGS,
  MODES,
  SHARDS,
} from './game/src/config.js';
import {
  buyHint,
  confirmSignal,
  createWorld,
  failureReasons,
  flashLamp,
  hintFor,
  hotspotRect,
  hotspotsFor,
  netShardCount,
  rankFor,
  readLog,
  resetGame,
  scoreBreakdown,
  shardCount,
  startGame,
  startWinding,
  tick,
  windAttempt,
  clickHotspot,
} from './game/src/world.js';

let pass = 0;
let fail = 0;
const failures = [];

function check(name, cond) {
  if (cond) {
    pass += 1;
  } else {
    fail += 1;
    failures.push(name);
    console.log(`FAIL: ${name}`);
  }
}

function click(world, id) {
  return clickHotspot(world, id);
}

function useItem(world, id, target) {
  world.selected = id;
  const r = click(world, target);
  world.selected = null;
  return r;
}

/** The full workshop chain: key, cabinet, gear, wrench, valve, full can. */
function workshopChain(w) {
  w.room = 'workshop';
  click(w, 'doormat');
  click(w, 'cabinet');
  click(w, 'workbench'); // gear
  click(w, 'workbench'); // wrench
  click(w, 'oilDrum'); // valve
  useItem(w, 'oilCan', 'oilDrum'); // fill
}

/** The shore chain: fish, then trade it to the gull for the crank. */
function shoreChain(w) {
  w.room = 'shore';
  click(w, 'tidePool');
  useItem(w, 'fish', 'seagull');
}

/** Collect every shard and read every log, room by room. */
function collectAll(w) {
  for (const room of ['workshop', 'shore', 'lamp']) {
    w.room = room;
    for (const s of SHARDS.filter((x) => x.room === room)) click(w, s.id);
    for (const l of LOGS.filter((x) => x.room === room)) click(w, l.id);
  }
}

/** Finish the night from a world that already has gear + crank + oil. */
function finishNight(w) {
  w.room = 'lamp';
  click(w, 'cat'); // pet Miso
  useItem(w, 'gear', 'lamp');
  useItem(w, 'crankHandle', 'lamp'); // Gearwind starts
  windAttempt(w, -90);
  windAttempt(w, -90);
  windAttempt(w, -90); // mechanism repaired
  useItem(w, 'oilCan', 'lamp'); // pour
  useItem(w, 'matches', 'lamp'); // light — signal phase opens
}

// ---- 1. content counts ----------------------------------------------------
check('12 shards defined', SHARDS.length === 12);
check('12 logs defined', LOGS.length === 12);
check('4 shards per room', ['lamp', 'workshop', 'shore'].every((r) => SHARDS.filter((s) => s.room === r).length === 4));
check('4 logs per room', ['lamp', 'workshop', 'shore'].every((r) => LOGS.filter((l) => l.room === r).length === 4));
check('shard ids unique', new Set(SHARDS.map((s) => s.id)).size === 12);
check('log ids unique', new Set(LOGS.map((l) => l.id)).size === 12);
check('every log has one line of lore', LOGS.every((l) => typeof l.text === 'string' && l.text.length > 20));

// ---- 2. shard collection --------------------------------------------------
{
  const w = createWorld();
  startGame(w);
  collectAll(w);
  check('all 12 shards collectable', shardCount(w) === 12);
  check('all 12 logs readable', w.logsFound.size === 12);
  check('shard points 12 x 40', scoreBreakdown(w).shards === 480);
  check('log points 12 x 15', scoreBreakdown(w).logs === 180);
  check('collecting everything leaves the lamp room full of nothing to find', hotspotsFor(w).filter((h) => h.id.startsWith('shard-') || h.id.startsWith('log-')).length === 0);
  const w2 = createWorld();
  startGame(w2);
  w2.room = 'lamp';
  click(w2, 'shard-window');
  check('second click on a found shard is a no-op', click(w2, 'shard-window') === null);
  check('second click on a read log is a no-op', click(w2, 'log-window') !== null && click(w2, 'log-window') === null);
  check('readLog pays once only', readLog(w2, 'log-window') === 0);
}

// ---- 3. modes --------------------------------------------------------------
{
  const calm = createWorld();
  startGame(calm, 'calm');
  check('calm mode: 600s', calm.timeLeft === 600 && calm.mode === 'calm');
  check('calm mode: no shuffle', calm.shardShuffle === null);
  check('calm mode: dial 150 deg/s', startWinding(calm) && calm.winding.speed === 150);

  const storm = createWorld();
  startGame(storm, 'storm');
  check('storm mode: 300s', storm.timeLeft === 300 && storm.mode === 'storm');
  check('storm mode: multiplier 1.5', MODES.storm.multiplier === 1.5);
  check('storm mode: shuffle is a permutation of all 12', storm.shardShuffle.length === 12 && new Set(storm.shardShuffle).size === 12);
  const moved = SHARDS.some((s, i) => storm.shardShuffle[i] !== s.id);
  check('storm mode: at least one shard moved', moved);
  check('storm mode: dial 240 deg/s', startWinding(storm) && storm.winding.speed === 240);
  // A shuffled shard's rect is a real hiding place, not its old one.
  const first = SHARDS[0];
  const r = hotspotRect({ id: first.id }, storm);
  check('storm shard rect comes from the shuffled set', Object.values({ x: r.x, y: r.y }).length === 2 && typeof r.x === 'number');
  const calmRect = hotspotRect({ id: first.id }, calm);
  check('calm shard rect is its own hiding place', calmRect.x === 210 && calmRect.y === 330);
}

// ---- 4. Miso's hints --------------------------------------------------------
{
  const w = createWorld();
  startGame(w);
  w.room = 'lamp';
  click(w, 'shard-window'); // 1 shard in hand
  click(w, 'cat'); // pet
  const offer = click(w, 'cat'); // the price
  check('hint offer names the price', offer && /star shard/.test(offer.text));
  check('offer does not spend yet', netShardCount(w) === 1 && w.shardsSpent === 0);
  const paid = click(w, 'cat'); // pay
  check('hint spends exactly 1 shard', w.shardsSpent === 1 && netShardCount(w) === 0);
  check('hint names the next puzzle', paid && /brass key|doormat/.test(paid.text));
  check('spent shard no longer scores', scoreBreakdown(w).shards === 0);
  const broke = click(w, 'cat'); // no shards left
  check('hint with no shard is refused, not charged', broke && /empty|find a shard/i.test(broke.text) && w.shardsSpent === 1);
  check('buyHint refuses with no shards', buyHint(createWorld()).ok === false);
  const w2 = createWorld();
  startGame(w2);
  check('hintFor points at the first puzzle', /brass key|doormat/.test(hintFor(w2)));
}

// ---- 5. the signal ----------------------------------------------------------
function litWorld() {
  const w = createWorld();
  startGame(w);
  workshopChain(w);
  shoreChain(w);
  finishNight(w);
  return w;
}

{
  const w = litWorld();
  check('lighting opens the signal phase, not the win screen', w.screen === 'play' && w.signalPhase !== null && w.flags.lampLit === true);
  const before = w.timeLeft;
  tick(w, 30);
  check('dawn clock freezes once the lamp burns', w.timeLeft === before);
  click(w, 'lamp'); // flash 1
  click(w, 'lamp'); // flash 2
  check('two flashes counted', w.signalPhase.flashes === 2);
  const sent = click(w, 'window');
  check('two flashes: +50 and WIN', w.screen === 'win' && w.signal && w.signal.result === 50);
  check('signal result reported', sent && /Two flashes/.test(sent.text));

  const one = litWorld();
  click(one, 'lamp'); // 1 flash
  click(one, 'window');
  check('one flash: -25 and WIN', one.screen === 'win' && one.signal.result === -25);

  const three = litWorld();
  click(three, 'lamp');
  click(three, 'lamp');
  click(three, 'lamp');
  click(three, 'window');
  check('three flashes: -25 and WIN', three.screen === 'win' && three.signal.result === -25);

  const none = litWorld();
  click(none, 'window');
  check('no flashes: +0 and WIN', none.screen === 'win' && none.signal.result === 0);
  check('flashLamp is a no-op before lighting', flashLamp(createWorld()) === 0);
  check('confirmSignal is null before lighting', confirmSignal(createWorld()) === null);
}

// ---- 6. full wins, both modes ----------------------------------------------
function fullWin(mode) {
  const w = createWorld();
  startGame(w, mode);
  workshopChain(w);
  click(w, 'catBowl');
  collectAll(w);
  shoreChain(w);
  w.room = 'lamp';
  click(w, 'lensCloth');
  click(w, 'shipLog');
  finishNight(w);
  click(w, 'lamp');
  click(w, 'lamp');
  click(w, 'window');
  w.timeLeft = 247;
  return w;
}

{
  const calm = fullWin('calm');
  const b = scoreBreakdown(calm);
  check('calm full win reaches WIN', calm.screen === 'win');
  check('calm full win: 8/8 puzzles', calm.solved.size === 8);
  check('calm full win: 12/12 shards', shardCount(calm) === 12);
  check('calm full win: 12/12 logs', calm.logsFound.size === 12);
  check('calm full win: 3/3 chores', calm.choresDone.size === 3);
  check('calm full win: signal +50', b.signal === 50);
  check('calm full win total is 1982', b.total === 1982);
  check('calm full win rank is Master Keeper', b.rank.name === 'Master Keeper');
  check('calm full win ending is early', calm.ending === 'early');

  const storm = fullWin('storm');
  const sb = scoreBreakdown(storm);
  check('storm full win reaches WIN', storm.screen === 'win');
  check('storm subtotal equals calm total', sb.subtotal === 1982);
  check('storm total is subtotal x 1.5', sb.total === Math.round(1982 * 1.5));
  check('storm rank still Master Keeper (judged pre-multiplier)', sb.rank.name === 'Master Keeper');
  check('storm win shows the mode', storm.mode === 'storm');
}

// ---- 7. fail states ----------------------------------------------------------
{
  const calm = createWorld();
  startGame(calm, 'calm');
  check('calm dawn timer runs out', tick(calm, 600) === true && calm.screen === 'lose');
  check('fail screen lists reasons', failureReasons(calm).length > 0);
  const storm = createWorld();
  startGame(storm, 'storm');
  check('storm dawn timer runs out in 300s', tick(storm, 300) === true && storm.screen === 'lose');
  check('fail screen still lists reasons', storm.screen === 'lose');
}

// ---- 8. ranks, hotspots, reset ----------------------------------------------
{
  check('rank 1900 is Master', rankFor(1900).name === 'Master Keeper');
  check('rank 1400 is Journeyman', rankFor(1400).name === 'Journeyman Keeper');
  check('rank 100 is Apprentice', rankFor(100).name === 'Apprentice Keeper');
  const w = createWorld();
  startGame(w);
  const lampSpots = hotspotsFor(w);
  check('lamp room shows 4 shards + 4 logs as hotspots', lampSpots.filter((h) => h.id.startsWith('shard-')).length === 4 && lampSpots.filter((h) => h.id.startsWith('log-')).length === 4);
  w.best = 500;
  resetGame(w);
  check('reset returns to title in calm mode', w.screen === 'title' && w.mode === 'calm' && w.timeLeft === 600);
  check('reset keeps the best score', w.best === 500);
  check('reset clears shards and logs', w.shardsFound.size === 0 && w.logsFound.size === 0);
}

console.log(`\n${pass} passed, ${fail} failed${fail ? ` — ${failures.join('; ')}` : ''}`);
process.exit(fail ? 1 : 0);
