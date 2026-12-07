// Screenshot scenes (?shot=start|play|workshop|end). Each one drives the
// real rules forward from a fresh world, so every frame is what a short
// game really looks like — the same seed always gives the same frame.

import { LOGS, SHARDS } from './config.js';
import { SCREENS, clickHotspot, setDialogue, startGame, windAttempt } from './world.js';

/** Play the real click handlers in order: doormat -> cabinet -> bench. */
function openCabinet(world) {
  clickHotspot(world, 'doormat');
  clickHotspot(world, 'cabinet');
}

/** The full workshop chain: key, cabinet, gear, wrench, valve, full can. */
function workshopChain(world) {
  openCabinet(world);
  clickHotspot(world, 'workbench'); // gear
  clickHotspot(world, 'workbench'); // wrench
  clickHotspot(world, 'oilDrum'); // valve, with wrench in pack
  world.selected = 'oilCan';
  clickHotspot(world, 'oilDrum'); // fill
  world.selected = null;
}

/** The shore chain: fish, then trade it to the gull for the crank. */
function shoreChain(world) {
  world.room = 'shore';
  clickHotspot(world, 'tidePool'); // fish
  world.selected = 'fish';
  clickHotspot(world, 'seagull'); // crank handle
  world.selected = null;
}

/** Click every shard in one room, then move on. */
function collectRoomShards(world, room) {
  world.room = room;
  for (const shard of SHARDS.filter((s) => s.room === room)) {
    clickHotspot(world, shard.id);
  }
}

/** Read every Keeper's Log page in one room. */
function readRoomLogs(world, room) {
  world.room = room;
  for (const log of LOGS.filter((l) => l.room === room)) {
    clickHotspot(world, log.id);
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * main.js renders one fixed frame at t = 2.5 after this runs.
 */
export function stageShot(name, world, sound) {
  world.screen = SCREENS.PLAY;
  if (name === 'workshop') {
    // Storm Night, mid-chain in the workshop: the hard mode, visible.
    startGame(world, 'storm');
    world.room = 'workshop';
    workshopChain(world);
    clickHotspot(world, 'catBowl'); // chore: feed Miso
    clickHotspot(world, 'shard-bench'); // one shard, from its shuffled place
    clickHotspot(world, 'log-bench'); // one log page
    world.selected = 'oilCan';
    setDialogue(world, 'Mara', 'Storm Night — five minutes, the shards have moved, the gears spin faster. Oil can full, gear and wrench in hand, Miso fed. The lamp room is upstairs. First, the shore.');
    return { screen: SCREENS.PLAY };
  }
  if (name === 'end') {
    startGame(world);
    // Play the whole night with the real handlers: 12/12 shards,
    // 12/12 logs, 3/3 chores, 3 perfect winds, a correct signal.
    world.room = 'workshop';
    workshopChain(world);
    clickHotspot(world, 'catBowl'); // chore 1: feed Miso
    collectRoomShards(world, 'workshop');
    readRoomLogs(world, 'workshop');
    shoreChain(world);
    collectRoomShards(world, 'shore');
    readRoomLogs(world, 'shore');
    world.room = 'lamp';
    collectRoomShards(world, 'lamp');
    readRoomLogs(world, 'lamp');
    clickHotspot(world, 'lensCloth'); // chore 2: polish the lens
    clickHotspot(world, 'shipLog'); // chore 3: log the ships
    clickHotspot(world, 'cat'); // pet Miso, for the score
    world.selected = 'gear';
    clickHotspot(world, 'lamp'); // fit gear
    world.selected = 'crankHandle';
    clickHotspot(world, 'lamp'); // seat the crank — the Gearwind starts
    windAttempt(world, -90); // perfect wind 1
    windAttempt(world, -90); // perfect wind 2
    windAttempt(world, -90); // perfect wind 3 — mechanism repaired
    world.selected = 'oilCan';
    clickHotspot(world, 'lamp'); // pour oil
    world.selected = 'matches';
    clickHotspot(world, 'lamp'); // light! — the signal phase opens
    world.selected = null;
    clickHotspot(world, 'lamp'); // flash 1
    clickHotspot(world, 'lamp'); // flash 2
    clickHotspot(world, 'window'); // send the signal — two flashes, +50, WIN
    world.timeLeft = 247; // a tidy time bonus for the breakdown
    return { screen: SCREENS.WIN };
  }
  if (name === 'play') {
    // Mid-action, not the early state: 6/8 puzzles, 6/12 shards, 3/12
    // logs, 5 pack objects, Mara beside the lamp, and a +100 pop.
    startGame(world);
    world.room = 'workshop';
    workshopChain(world);
    shoreChain(world);
    world.room = 'lamp';
    world.selected = 'gear';
    clickHotspot(world, 'lamp'); // fit gear
    clickHotspot(world, 'shard-window'); // shard 1
    clickHotspot(world, 'shard-lens'); // shard 2
    clickHotspot(world, 'shard-lantern'); // shard 3
    clickHotspot(world, 'shard-chart'); // shard 4
    world.room = 'workshop';
    clickHotspot(world, 'shard-bench'); // shard 5
    clickHotspot(world, 'shard-shelf'); // shard 6
    clickHotspot(world, 'log-window'); // log 1 — wrong room, no-op, stays honest
    world.room = 'lamp';
    clickHotspot(world, 'log-window'); // log 1
    clickHotspot(world, 'log-lens'); // log 2
    clickHotspot(world, 'log-storm'); // log 3
    world.selected = 'crankHandle';
    setDialogue(world, 'Mara', 'The gear is in — now the crank. Wind it: click when the gold mark crosses the notch. Three perfect winds and the lamp turns again.');
    return { screen: SCREENS.PLAY, pops: [{ text: '+100', x: 640, y: 300 }] };
  }
  // Default: title screen.
  world.screen = SCREENS.TITLE;
  return { screen: SCREENS.TITLE };
}
