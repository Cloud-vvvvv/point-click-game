// The Clockwork Lighthouse — the game world, pure logic, no DOM.
// A hotspot is { id, room, x, y, w, h, label, icon, when, look, act }.
// `act(state, itemId)` mutates the state and returns a result
// { speaker, text, score?, sound?, room? } for main.js to play out.

import {
  CAT_SCORE,
  CHORE_SCORE,
  CHORES,
  DAWN_SECONDS,
  ENDINGS,
  ITEMS,
  LOGS,
  LOG_SCORE,
  MODES,
  PUZZLE_SCORE,
  PUZZLES,
  RANKS,
  SHARD_SCORE,
  SHARDS,
  SIGNAL_BONUS,
  SIGNAL_PENALTY,
  TIME_BONUS_CAP,
  TIME_BONUS_PER_SECOND,
  WIND_NEEDED,
  WIND_NOTCH_DEG,
  WIND_SCORE,
  WIND_SPEED_PER_HIT,
  WIND_TOLERANCE_DEG,
} from './config.js';
import { makeRng } from './random.js';

export const SCREENS = { TITLE: 'title', PLAY: 'play', WIN: 'win', LOSE: 'lose' };

export function createWorld(seed = 20261207) {
  return {
    seed,
    screen: SCREENS.TITLE,
    room: 'lamp',
    mode: 'calm', // 'calm' | 'storm'
    timeLeft: DAWN_SECONDS,
    score: 0,
    solved: new Set(),
    shardsFound: new Set(),
    shardsSpent: 0, // shards traded to Miso for hints
    logsFound: new Set(),
    choresDone: new Set(),
    winding: null, // Gearwind mini-game state while it runs
    windScore: 0, // points earned from perfect winds
    signalPhase: null, // { flashes } once the lamp burns, before the night ends
    signal: null, // { flashes, result } once the ships have been signalled
    shardShuffle: null, // Storm Night: permutation of shard ids over positions
    ending: null, // 'early' | 'late', set when the lamp is lit
    inventory: [],
    selected: null,
    dialogue: null,
    flags: {},
    moves: 0,
    startedAt: 0,
    best: 0,
    // Render-side ambient state, seeded by main.js.
    fireflies: [],
    stars: [],
  };
}

export function hasItem(state, id) {
  return state.inventory.includes(id);
}

export function giveItem(state, id) {
  if (!hasItem(state, id)) state.inventory.push(id);
}

export function takeItem(state, id) {
  state.inventory = state.inventory.filter((x) => x !== id);
  if (state.selected === id) state.selected = null;
}

export function solvePuzzle(state, id) {
  if (state.solved.has(id)) return 0;
  state.solved.add(id);
  state.score += PUZZLE_SCORE;
  return PUZZLE_SCORE;
}

export function setDialogue(state, speaker, text) {
  state.dialogue = { speaker, text };
}

export function shardCount(state) {
  return state.shardsFound.size;
}

/** Shards still in hand — spent ones no longer count toward the score. */
export function netShardCount(state) {
  return Math.max(0, state.shardsFound.size - state.shardsSpent);
}

export function timeBonus(state) {
  return Math.min(TIME_BONUS_CAP, Math.max(0, Math.floor(state.timeLeft)) * TIME_BONUS_PER_SECOND);
}

export function rankFor(score) {
  for (const rank of RANKS) {
    if (score >= rank.min) return rank;
  }
  return RANKS[RANKS.length - 1];
}

/** Final score breakdown, for the win / lose screen. Ranks are judged on
 * the pre-multiplier subtotal, so Storm Night's x1.5 does not buy a rank. */
export function scoreBreakdown(state) {
  const puzzles = state.solved.size * PUZZLE_SCORE;
  const shards = netShardCount(state) * SHARD_SCORE;
  const logs = state.logsFound.size * LOG_SCORE;
  const cat = state.flags.catPetted ? CAT_SCORE : 0;
  const chores = state.choresDone.size * CHORE_SCORE;
  const wind = state.windScore;
  const signal = state.signal ? state.signal.result : 0;
  const time = state.screen === SCREENS.WIN ? timeBonus(state) : 0;
  const subtotal = puzzles + shards + logs + cat + chores + wind + signal + time;
  const multiplier = MODES[state.mode].multiplier;
  return {
    puzzles,
    shards,
    logs,
    cat,
    chores,
    wind,
    signal,
    time,
    subtotal,
    multiplier,
    total: Math.round(subtotal * multiplier),
    rank: rankFor(subtotal),
  };
}

/** Short reasons the night failed, for the lose screen. */
export function failureReasons(state) {
  const reasons = [];
  if (!state.flags.gearFitted) reasons.push('the brass gear never reached the lamp');
  if (!state.flags.crankFitted) reasons.push('the crank handle never turned the gears');
  if (!state.flags.oilPoured) reasons.push('the oil can stayed empty');
  if (!state.flags.lampLit) reasons.push('no match ever touched the wick');
  if (state.choresDone.size === 0) reasons.push('nobody fed the cat or logged the ships');
  if (state.logsFound.size === 0) reasons.push("no keeper's log pages were read");
  return reasons.slice(0, 3);
}

/** Do one storm chore. Returns the points earned (0 if already done). */
export function doChore(state, id) {
  if (state.choresDone.has(id)) return 0;
  state.choresDone.add(id);
  state.score += CHORE_SCORE;
  return CHORE_SCORE;
}

/** Read one Keeper's Log page. Returns the points earned (0 if read). */
export function readLog(state, id) {
  if (state.logsFound.has(id)) return 0;
  state.logsFound.add(id);
  state.score += LOG_SCORE;
  return LOG_SCORE;
}

// ---- Miso's hints ---------------------------------------------------------
// Miso knows where everything is — but her hints cost one star shard
// each. The keeper chooses: spend a shard, or search unaided.

/** The next useful thing to find: an unsolved puzzle, then a shard, then a log. */
export function hintFor(state) {
  const nextPuzzle = PUZZLES.find((p) => !state.solved.has(p.id));
  if (nextPuzzle) {
    const hints = {
      key: 'the brass key is under the doormat in the workshop — I sleep on that mat, I would know.',
      cabinet: 'the locked cabinet wants the brass key. The oil can and matches live inside it.',
      valve: 'the oil-drum valve is rusted shut. There is a wrench on the workbench.',
      oil: 'fill the oil can at the drum, once the valve turns. The lamp drinks it up.',
      fish: 'a silver fish flicks in the tide pool on the shore. Quick paws, Mara.',
      gull: 'the grey gull on the shore wants a fish, and it is sitting on a crank handle.',
      mechanism: 'fit the gear, then the crank — and wind the gears when the gold mark crosses the notch.',
      light: 'oil in, wick wet. One match and we are a lighthouse again.',
    };
    return `Miso's hint: ${hints[nextPuzzle.id] || 'keep looking, Mara.'}`;
  }
  const shard = SHARDS.find((s) => !state.shardsFound.has(s.id));
  if (shard) return `Miso's hint: a star shard hides where the log says — ${shard.label}`;
  const log = LOGS.find((l) => !state.logsFound.has(l.id));
  if (log) return `Miso's hint: a keeper's log page waits in the ${log.room === 'lamp' ? 'lamp room' : log.room === 'workshop' ? 'workshop' : 'cliff shore'}. Read it.`;
  return 'Miso stretches. There is nothing left to find, Mara — light the lamp.';
}

/** Spend one shard on Miso's hint. Returns { ok, text } — ok is false
 * when the keeper has no unspent shard to pay with. */
export function buyHint(state) {
  if (netShardCount(state) <= 0) {
    return { ok: false, text: 'Mrrp. (Translation: a hint costs one star shard, and your pockets are empty. Find a shard first.)' };
  }
  state.shardsSpent += 1;
  takeItem(state, 'shard');
  return { ok: true, text: hintFor(state) };
}

// ---- the Gearwind ---------------------------------------------------------
// Relighting needs the gears aligned: a dial spins, and the keeper clicks
// when the gold mark crosses the notch at the top. Three perfect winds
// and the mechanism turns again. Storm Night spins the dial faster.

export function startWinding(state) {
  if (state.winding) return false;
  state.winding = { angle: 0, speed: MODES[state.mode].windSpeed, hits: 0, needed: WIND_NEEDED };
  return true;
}

export function cancelWinding(state) {
  state.winding = null;
}

export function windTick(state, dt) {
  if (!state.winding) return;
  state.winding.angle = (state.winding.angle + state.winding.speed * dt) % 360;
}

/** Smallest angular distance between two angles, in degrees. */
function angleDiff(a, b) {
  return Math.abs(((a - b) % 360 + 540) % 360 - 180);
}

/**
 * Attempt one wind. `forcedAngle` (degrees) is a test/staging hook — when
 * given, the dial is judged at that angle instead of its live angle.
 * Returns { hit, complete, score }.
 */
export function windAttempt(state, forcedAngle) {
  if (!state.winding) return null;
  const w = state.winding;
  const angle = forcedAngle !== undefined ? forcedAngle : w.angle;
  if (angleDiff(angle, WIND_NOTCH_DEG) <= WIND_TOLERANCE_DEG) {
    w.hits += 1;
    w.speed += WIND_SPEED_PER_HIT;
    state.windScore += WIND_SCORE;
    state.score += WIND_SCORE;
    if (w.hits >= w.needed) {
      state.winding = null;
      state.flags.crankFitted = true;
      takeItem(state, 'crankHandle');
      solvePuzzle(state, 'mechanism');
      return { hit: true, complete: true, score: WIND_SCORE + PUZZLE_SCORE };
    }
    return { hit: true, complete: false, score: WIND_SCORE };
  }
  return { hit: false, complete: false, score: 0 };
}

// ---- the signal -----------------------------------------------------------
// Once the lamp burns, the night is not over: three freighters hold off
// the point, waiting for the signal. The ship's log says two flashes
// mean safe passage. Click the lamp to flash, then click the storm
// window to send the signal. Two flashes: +50. Any other count: -25.
// No flashes at all: the ships simply wait, no bonus, no penalty.

export function flashLamp(state) {
  if (!state.signalPhase) return 0;
  state.signalPhase.flashes += 1;
  return state.signalPhase.flashes;
}

/** Send the signal from the storm window. Ends the night (WIN). */
export function confirmSignal(state) {
  if (!state.signalPhase) return null;
  const flashes = state.signalPhase.flashes;
  const result = flashes === 2 ? SIGNAL_BONUS : flashes === 0 ? 0 : -SIGNAL_PENALTY;
  state.signal = { flashes, result };
  state.signalPhase = null;
  state.screen = SCREENS.WIN;
  const b = scoreBreakdown(state);
  state.score = b.total;
  return { flashes, result };
}

function shardHotspot(shard) {
  return {
    id: shard.id,
    room: shard.room,
    x: 0, y: 0, w: 0, h: 0, // positioned by render.js per room layout
    label: 'Star shard',
    icon: 'shard',
    when: (s) => !s.shardsFound.has(shard.id),
    look: shard.label,
    act: (s) => {
      s.shardsFound.add(shard.id);
      giveItem(s, 'shard');
      s.score += SHARD_SCORE;
      return {
        speaker: 'Mara',
        text: `A star shard! That's ${shardCount(s)} of 12. It hums like a struck bell. (+${SHARD_SCORE})`,
        score: SHARD_SCORE,
        sound: 'chime',
      };
    },
  };
}

function logHotspot(log) {
  return {
    id: log.id,
    room: log.room,
    x: log.x, y: log.y, w: log.w, h: log.h,
    label: log.label,
    icon: 'log',
    when: (s) => !s.logsFound.has(log.id),
    look: "A page from the keeper's log, tucked where the wind left it.",
    act: (s) => {
      const pts = readLog(s, log.id);
      return {
        speaker: 'Mara',
        text: `${log.text}`,
        score: pts,
        sound: 'chime',
      };
    },
  };
}

// ---- hotspot tables -------------------------------------------------------

function lampHotspots() {
  return [
    {
      id: 'lamp', room: 'lamp', x: 560, y: 90, w: 160, h: 240,
      label: 'The great lamp', icon: 'lamp',
      when: () => true,
      look: 'The great lamp, dark and cold. The lens is clean, the wick is dry, and the mechanism is missing two pieces.',
      act: (s, item) => {
        if (s.signalPhase) {
          const n = flashLamp(s);
          return { speaker: 'Mara', text: `Flash ${n}! The beam sweeps the waiting ships. The log said two flashes mean safe passage — click the storm window when the signal is right.`, sound: 'fit' };
        }
        if (s.flags.lampLit) {
          return { speaker: 'Mara', text: 'The lamp burns bright. Every ship for twenty miles can see it now.', sound: 'chime' };
        }
        if (item === 'gear' && !s.flags.gearFitted) {
          s.flags.gearFitted = true;
          takeItem(s, 'gear');
          return { speaker: 'Mara', text: 'The brass gear slots into the mechanism with a satisfying click. One piece to go.', sound: 'fit' };
        }
        if (item === 'crankHandle' && s.flags.gearFitted && !s.flags.crankFitted) {
          if (s.winding) {
            return { speaker: 'Mara', text: 'The gears are turning — click when the gold mark crosses the notch! Three perfect winds.', sound: 'click' };
          }
          startWinding(s);
          return { speaker: 'Mara', text: 'The crank seats into the socket — but the gears are stiff with cold. Wind them: click when the gold mark crosses the notch. Three perfect winds!', sound: 'fit' };
        }
        if (item === 'crankHandle' && !s.flags.gearFitted) {
          return { speaker: 'Mara', text: 'The crank has nothing to turn — a gear is missing from the mechanism first.', sound: 'error' };
        }
        if (item === 'oilCan' && s.flags.crankFitted && !s.flags.oilPoured) {
          if (!s.flags.oilFilled) return { speaker: 'Mara', text: 'The can is empty. Fill it at the oil drum in the workshop first.', sound: 'error' };
          s.flags.oilPoured = true;
          takeItem(s, 'oilCan');
          return { speaker: 'Mara', text: 'Oil glugs into the reservoir. The wick drinks it up, dark and ready.', sound: 'pour' };
        }
        if (item === 'matches' && s.flags.oilPoured && s.flags.crankFitted) {
          s.flags.lampLit = true;
          takeItem(s, 'matches');
          solvePuzzle(s, 'light');
          s.ending = s.timeLeft >= 180 ? 'early' : 'late';
          // The night is not over yet: the ships are waiting for the
          // signal. The dawn clock stops here — the lamp is lit.
          s.signalPhase = { flashes: 0 };
          return { speaker: 'Mara', text: 'The match catches — the lamp ROARS awake, and its beam sweeps the storm! Now signal the ships: the log said two flashes mean safe passage. Click the lamp to flash, then the storm window to send it. (+100)', score: PUZZLE_SCORE, sound: 'win' };
        }
        if (item === 'matches') {
          return { speaker: 'Mara', text: 'Nothing to light yet. The lamp needs its mechanism repaired and oil in the reservoir first.', sound: 'error' };
        }
        if (item) {
          return { speaker: 'Mara', text: `The ${ITEMS[item].name.toLowerCase()} doesn't belong on the lamp.`, sound: 'error' };
        }
        if (s.winding) return { speaker: 'Mara', text: 'The gears are turning — click when the gold mark crosses the notch! Three perfect winds.', sound: 'click' };
        if (!s.flags.gearFitted) return { speaker: 'Mara', text: 'The mechanism is missing a gear and its crank handle. The workbench downstairs had a gear, I think.', sound: 'click' };
        if (!s.flags.crankFitted) return { speaker: 'Mara', text: 'The gear is in. Now the crank handle — something shiny has gone missing, and the gull on the shore loves shiny things.', sound: 'click' };
        if (!s.flags.oilPoured) return { speaker: 'Mara', text: 'The mechanism turns. Now oil in the reservoir, then a match.', sound: 'click' };
        return { speaker: 'Mara', text: 'Oil in, wick wet. One match and we are a lighthouse again.', sound: 'click' };
      },
    },
    {
      id: 'cat', room: 'lamp', x: 880, y: 400, w: 150, h: 90,
      label: 'Miso the cat', icon: 'cat',
      when: () => true,
      look: 'Miso, the lighthouse cat, asleep on the lens cloth in a perfect cinnamon swirl. She has seen a hundred storms and slept through all of them.',
      act: (s, item) => {
        if (item === 'fish') {
          return { speaker: 'Miso', text: 'Mrrp? …MRRP! (She eats the fish in three bites and purrs like a small engine.)', sound: 'purr' };
        }
        if (!s.flags.catPetted) {
          s.flags.catPetted = true;
          s.score += CAT_SCORE;
          return { speaker: 'Miso', text: `Mrrrp. (Miso headbutts your hand and purrs. The night feels less long.) (+${CAT_SCORE})`, score: CAT_SCORE, sound: 'purr' };
        }
        // Miso's hints cost one star shard each — the keeper chooses:
        // click once to hear the price, click again to pay, or walk away.
        if (!s.flags.hintOffered) {
          s.flags.hintOffered = true;
          return { speaker: 'Miso', text: 'Mrrp? (Translation: I know where everything is. One star shard buys one hint. Click me again to pay — or go search yourself.)', sound: 'purr' };
        }
        const bought = buyHint(s);
        if (!bought.ok) {
          return { speaker: 'Miso', text: bought.text, sound: 'purr' };
        }
        return { speaker: 'Miso', text: bought.text, sound: 'chime' };
      },
    },
    {
      id: 'window', room: 'lamp', x: 80, y: 120, w: 170, h: 210,
      label: 'Storm window', icon: 'window',
      when: () => true,
      look: 'Rain hammers the glass. Out there, somewhere in the dark, ships are waiting for a light that is not burning.',
      act: (s) => {
        if (s.signalPhase) {
          const sent = confirmSignal(s);
          if (sent.result > 0) {
            return { speaker: 'Mara', text: `Two flashes — the ships turn for home, safe passage granted. The night is won. (+${sent.result})`, score: sent.result, sound: 'win' };
          }
          if (sent.result < 0) {
            return { speaker: 'Mara', text: `The signal goes out — ${sent.flashes} flash${sent.flashes === 1 ? '' : 'es'}, not two. The ships hold off, wary. The lamp burns, but the night cost us. (${sent.result})`, score: sent.result, sound: 'error' };
          }
          return { speaker: 'Mara', text: 'No signal sent — the ships wait for another night. The lamp burns, and that is enough. (+0)', sound: 'click' };
        }
        const left = Math.max(0, Math.ceil(s.timeLeft / 60));
        return { speaker: 'Mara', text: `The storm is getting worse. About ${left} minutes of night left before dawn — and dawn without a lamp is just a shipwreck waiting to happen.`, sound: 'click' };
      },
    },
    {
      id: 'crankSocket', room: 'lamp', x: 740, y: 300, w: 90, h: 90,
      label: 'Crank socket', icon: 'crank',
      when: (s) => !s.flags.crankFitted,
      look: 'An empty square socket beside the lamp. A crank handle would fit here — if I had one.',
      act: (s, item) => {
        if (item === 'crankHandle' && s.flags.gearFitted) {
          if (s.winding) {
            return { speaker: 'Mara', text: 'The gears are turning — click when the gold mark crosses the notch!', sound: 'click' };
          }
          startWinding(s);
          return { speaker: 'Mara', text: 'The crank seats into the socket. Now wind the gears — click when the gold mark crosses the notch. Three perfect winds!', sound: 'fit' };
        }
        return { speaker: 'Mara', text: 'Empty socket. It wants a crank handle — and the gear has to go in first.', sound: 'error' };
      },
    },
    {
      id: 'lensCloth', room: 'lamp', x: 1080, y: 380, w: 120, h: 90,
      label: 'Lens cloth', icon: 'cloth',
      when: (s) => !s.choresDone.has('polish'),
      look: 'The lens cloth, soft and clean, folded over the rail. The lens deserves a shine before it burns.',
      act: (s) => {
        const pts = doChore(s, 'polish');
        return { speaker: 'Mara', text: `The lens gleams — every scratch polished out, ready to throw the beam for miles. Night Log: lens polished. (+${pts})`, score: pts, sound: 'chime' };
      },
    },
    {
      id: 'shipLog', room: 'lamp', x: 270, y: 480, w: 110, h: 60,
      label: "Ship's log", icon: 'log',
      when: (s) => !s.choresDone.has('log'),
      look: "The ship's log, open on its stand. Three freighters passed in the storm, waiting on our light.",
      act: (s) => {
        const pts = doChore(s, 'log');
        return { speaker: 'Mara', text: `Logged: three freighters holding off the point, waiting for the light. Night Log: ships logged. The log says two flashes mean safe passage. (+${pts})`, score: pts, sound: 'chime' };
      },
    },
    { id: 'stairs-down', room: 'lamp', x: 40, y: 470, w: 150, h: 70, label: 'Downstairs', icon: 'stairs', nav: 'workshop',
      when: () => true, look: 'The spiral stair down to the workshop.', act: (s) => ({ speaker: '', text: '', room: 'workshop', sound: 'step' }) },
    ...SHARDS.filter((sh) => sh.room === 'lamp').map(shardHotspot),
    ...LOGS.filter((l) => l.room === 'lamp').map(logHotspot),
  ];
}

function workshopHotspots() {
  return [
    {
      id: 'doormat', room: 'workshop', x: 90, y: 470, w: 170, h: 60,
      label: 'Doormat', icon: 'mat',
      when: (s) => !s.flags.keyFound,
      look: 'A worn mat that says WELCOME in faded letters. Something lumpy hides underneath.',
      act: (s) => {
        s.flags.keyFound = true;
        giveItem(s, 'brassKey');
        solvePuzzle(s, 'key');
        return { speaker: 'Mara', text: 'The brass key! I hid it under the mat in the spring and forgot it by summer. (+100)', score: PUZZLE_SCORE, sound: 'pickup' };
      },
    },
    {
      id: 'cabinet', room: 'workshop', x: 980, y: 130, w: 190, h: 280,
      label: 'Locked cabinet', icon: 'box',
      when: () => true,
      look: 'The supply cabinet, locked tight. Oil cans and matches live in there.',
      act: (s, item) => {
        if (s.flags.cabinetOpen) return { speaker: 'Mara', text: 'The cabinet stands open, its shelves picked clean of oil and matches.', sound: 'click' };
        if (item === 'brassKey' || (hasItem(s, 'brassKey') && !item)) {
          s.flags.cabinetOpen = true;
          takeItem(s, 'brassKey');
          giveItem(s, 'oilCan');
          giveItem(s, 'matches');
          solvePuzzle(s, 'cabinet');
          return { speaker: 'Mara', text: 'Click! Inside: the oil can and a tin of long matches. Now I need oil — the drum by the bench. (+100)', score: PUZZLE_SCORE, sound: 'unlock' };
        }
        return { speaker: 'Mara', text: 'Locked. The key is around here somewhere — I always hide it somewhere obvious and then forget where.', sound: 'error' };
      },
    },
    {
      id: 'workbench', room: 'workshop', x: 420, y: 300, w: 300, h: 150,
      label: 'Workbench', icon: 'bench',
      when: () => true,
      look: 'The workbench: a brass gear, a wrench, and three generations of lighthouse-keeper clutter.',
      act: (s, item) => {
        if (!s.flags.gearTaken) {
          s.flags.gearTaken = true;
          giveItem(s, 'gear');
          return { speaker: 'Mara', text: 'The brass gear comes off the bench. It still turns smoothly — it belongs in the lamp mechanism.', sound: 'pickup' };
        }
        if (!s.flags.wrenchTaken) {
          s.flags.wrenchTaken = true;
          giveItem(s, 'wrench');
          return { speaker: 'Mara', text: 'And the wrench. Heavy, honest — good for a stuck valve.', sound: 'pickup' };
        }
        return { speaker: 'Mara', text: 'The bench is down to rags and screws. Everything useful is in my pockets now.', sound: 'click' };
      },
    },
    {
      id: 'oilDrum', room: 'workshop', x: 760, y: 380, w: 130, h: 140,
      label: 'Oil drum', icon: 'oil',
      when: () => true,
      look: 'The lamp-oil drum. Its valve has rusted shut — it has not been opened since the spring.',
      act: (s, item) => {
        if (!s.flags.drumOpen) {
          if (item === 'wrench' || hasItem(s, 'wrench')) {
            s.flags.drumOpen = true;
            solvePuzzle(s, 'valve');
            return { speaker: 'Mara', text: 'The wrench bites, the valve screams, and then — oil, black and sweet-smelling. The drum is open. (+100)', score: PUZZLE_SCORE, sound: 'fit' };
          }
          return { speaker: 'Mara', text: 'The valve will not budge by hand. It needs a wrench — there was one on the workbench.', sound: 'error' };
        }
        if (item === 'oilCan' && !s.flags.oilFilled) {
          s.flags.oilFilled = true;
          solvePuzzle(s, 'oil');
          return { speaker: 'Mara', text: 'The can fills to the brim. Lamp oil, ready for the lamp room. (+100)', score: PUZZLE_SCORE, sound: 'pour' };
        }
        if (s.flags.oilFilled) return { speaker: 'Mara', text: 'The drum gurgles, half full. The can is already full — up the stairs, Mara.', sound: 'click' };
        return { speaker: 'Mara', text: 'The drum is open. Bring the oil can here to fill it.', sound: 'click' };
      },
    },
    {
      id: 'catBowl', room: 'workshop', x: 240, y: 480, w: 120, h: 60,
      label: "Miso's bowl", icon: 'bowl',
      when: (s) => !s.choresDone.has('feed'),
      look: "Miso's bowl, empty and polished clean by one hopeful tongue. A keeper feeds the cat before the storm, not after.",
      act: (s) => {
        const pts = doChore(s, 'feed');
        return { speaker: 'Miso', text: `Mrrp! (You fill the bowl. Miso eats like a small storm and purrs her thanks. Night Log: cat fed.) (+${pts})`, score: pts, sound: 'purr' };
      },
    },
    { id: 'stairs-up', room: 'workshop', x: 40, y: 60, w: 150, h: 70, label: 'Upstairs', icon: 'stairs', nav: 'lamp',
      when: () => true, look: 'The spiral stair up to the lamp room.', act: (s) => ({ speaker: '', text: '', room: 'lamp', sound: 'step' }) },
    { id: 'door-shore', room: 'workshop', x: 1090, y: 430, w: 150, h: 110, label: 'To the shore', icon: 'door', nav: 'shore',
      when: () => true, look: 'The cottage door, salt-swollen, opening onto the cliff path.', act: (s) => ({ speaker: '', text: '', room: 'shore', sound: 'step' }) },
    ...SHARDS.filter((sh) => sh.room === 'workshop').map(shardHotspot),
    ...LOGS.filter((l) => l.room === 'workshop').map(logHotspot),
  ];
}

function shoreHotspots() {
  return [
    {
      id: 'tidePool', room: 'shore', x: 180, y: 400, w: 260, h: 120,
      label: 'Tide pool', icon: 'pool',
      when: () => true,
      look: 'A tide pool, clear as glass. Something silver flicks between the anemones.',
      act: (s) => {
        if (!s.flags.fishCaught) {
          s.flags.fishCaught = true;
          giveItem(s, 'fish');
          solvePuzzle(s, 'fish');
          return { speaker: 'Mara', text: 'Got it! A fat silver fish, still flopping. The gull on the rocks would trade its whole shiny hoard for this. (+100)', score: PUZZLE_SCORE, sound: 'pickup' };
        }
        return { speaker: 'Mara', text: 'The pool is quiet now. Anemones wave, crabs sidestep, nothing silver left.', sound: 'click' };
      },
    },
    {
      id: 'seagull', room: 'shore', x: 900, y: 150, w: 190, h: 150,
      label: 'Seagull nest', icon: 'bird',
      when: () => true,
      look: 'A great grey gull on a nest of driftwood and stolen shine. Something brassy glints under its wing — a crank handle!',
      act: (s, item) => {
        if (s.flags.gullFed) return { speaker: 'Gull', text: 'Keh. (The gull is asleep, full and happy, on an empty nest.)', sound: 'squawk' };
        if (item === 'fish') {
          takeItem(s, 'fish');
          s.flags.gullFed = true;
          giveItem(s, 'crankHandle');
          solvePuzzle(s, 'gull');
          return { speaker: 'Gull', text: 'KEH-KEH! The gull snatches the fish, drops the shiny crank handle at your feet, and flaps off to brag. (+100)', score: PUZZLE_SCORE, sound: 'squawk' };
        }
        return { speaker: 'Gull', text: 'Keh! (It puffs up over its hoard. It will not trade shine for nothing — gulls want fish.)', sound: 'squawk' };
      },
    },
    {
      id: 'driftwood', room: 'shore', x: 620, y: 440, w: 220, h: 80,
      label: 'Driftwood', icon: 'wood',
      when: () => true,
      look: 'A pale rib of driftwood, worn smooth by ten winters of sea.',
      act: (s) => ({ speaker: 'Mara', text: 'Good driftwood. In summer I would carve it. Tonight the lamp comes first.', sound: 'click' }),
    },
    {
      id: 'rowboat', room: 'shore', x: 1080, y: 420, w: 170, h: 100,
      label: 'Old rowboat', icon: 'boat',
      when: () => true,
      look: 'The old rowboat, pulled above the tide line, its paint peeling like birch bark.',
      act: (s) => ({ speaker: 'Mara', text: 'The rowboat leaks in three places and I love it anyway. Not tonight, old friend.', sound: 'click' }),
    },
    { id: 'path-back', room: 'shore', x: 40, y: 470, w: 150, h: 70, label: 'Back inside', icon: 'door', nav: 'workshop',
      when: () => true, look: 'The path back up to the cottage.', act: (s) => ({ speaker: '', text: '', room: 'workshop', sound: 'step' }) },
    ...SHARDS.filter((sh) => sh.room === 'shore').map(shardHotspot),
    ...LOGS.filter((l) => l.room === 'shore').map(logHotspot),
  ];
}

export const HOTSPOTS = [...lampHotspots(), ...workshopHotspots(), ...shoreHotspots()];

/** Hotspots visible right now in the current room, in draw order. */
export function hotspotsFor(state) {
  return HOTSPOTS.filter((h) => h.room === state.room && h.when(state));
}

/** Position of a shard hotspot inside its room (render layout). In Storm
 * Night the shards have moved: the state's shuffle permutes which shard
 * sits at which hiding place. */
export const SHARD_POSITIONS = {
  'shard-window': { x: 210, y: 330, w: 40, h: 40 },
  'shard-lens': { x: 1030, y: 330, w: 40, h: 40 },
  'shard-lantern': { x: 300, y: 90, w: 40, h: 40 },
  'shard-chart': { x: 1140, y: 250, w: 40, h: 40 },
  'shard-bench': { x: 700, y: 470, w: 40, h: 40 },
  'shard-shelf': { x: 760, y: 60, w: 40, h: 40 },
  'shard-clock': { x: 860, y: 180, w: 40, h: 40 },
  'shard-door': { x: 1200, y: 380, w: 40, h: 40 },
  'shard-driftwood': { x: 700, y: 420, w: 40, h: 40 },
  'shard-boat': { x: 1150, y: 400, w: 40, h: 40 },
  'shard-moon': { x: 1080, y: 60, w: 40, h: 40 },
  'shard-wave': { x: 500, y: 300, w: 40, h: 40 },
};

/** The clickable rect of a hotspot. Shards live at fixed positions (or
 * shuffled ones in Storm Night); log pages and everything else carry
 * their own rect. */
export function hotspotRect(h, state) {
  if (h.id.startsWith('shard-')) {
    if (state && state.mode === 'storm' && state.shardShuffle) {
      const ids = SHARDS.map((s) => s.id);
      const idx = ids.indexOf(h.id);
      const key = state.shardShuffle[idx];
      return SHARD_POSITIONS[key];
    }
    return SHARD_POSITIONS[h.id];
  }
  return { x: h.x, y: h.y, w: h.w, h: h.h };
}

/** Point (canvas coords) inside a hotspot rect? */
export function pointInHotspot(h, px, py, state) {
  const r = hotspotRect(h, state);
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

/** Click a hotspot by id. Returns the result for main.js to present. */
export function clickHotspot(state, id) {
  const hot = HOTSPOTS.find((h) => h.id === id && h.room === state.room);
  if (!hot || !hot.when(state)) return null;
  state.moves += 1;
  const item = state.selected;
  const result = hot.act(state, item || undefined);
  if (result.room) {
    state.room = result.room;
    state.selected = null;
  }
  if (result.text) setDialogue(state, result.speaker || 'Mara', result.text);
  return result;
}

/** Click empty scene space: Mara looks around. */
export function clickEmpty(state) {
  const lines = [
    'Rain on stone, wind in the wires. Somewhere out there, ships wait for light.',
    'Miso snores somewhere nearby. The night is long, but the list is short: gear, crank, oil, match.',
    'The lighthouse groans in the wind, the way old houses do when they are thinking.',
  ];
  setDialogue(state, 'Mara', lines[state.moves % lines.length]);
  return { speaker: 'Mara', text: state.dialogue.text, sound: 'click' };
}

/** Tick the dawn clock. Returns true when time runs out. Once the lamp
 * is lit the clock stops — the night is won, only the signal remains. */
export function tick(state, dt) {
  if (state.screen !== SCREENS.PLAY) return false;
  if (state.flags.lampLit) return false;
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.screen = SCREENS.LOSE;
    const b = scoreBreakdown(state);
    state.score = b.total;
    return true;
  }
  return false;
}

export function startGame(state, mode = 'calm') {
  state.mode = mode;
  state.timeLeft = MODES[mode].seconds;
  if (mode === 'storm') {
    // Shuffle the shards over their hiding places, seeded so the same
    // night always hides them the same way.
    const rng = makeRng(state.seed + 99);
    const ids = SHARDS.map((s) => s.id);
    for (let i = ids.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    state.shardShuffle = ids;
  } else {
    state.shardShuffle = null;
  }
  state.screen = SCREENS.PLAY;
  state.room = 'lamp';
  setDialogue(
    state,
    'Mara',
    mode === 'storm'
      ? 'Storm Night! Five minutes, the shards have moved, the gears spin faster, and every point is worth half as much again. Gear, crank, oil, match — find them all before dawn. Miso, you are on mouse duty.'
      : 'The lamp is dark and a storm is coming. Gear, crank, oil, match — find them all before dawn. The crank needs the Gearwind: click when the gold mark crosses the notch. Miso, you are on mouse duty.',
  );
}

export function resetGame(state) {
  const fresh = createWorld(state.seed);
  fresh.best = state.best;
  Object.assign(state, fresh);
}

/** All puzzle ids, for the HUD progress counter. */
export function puzzleList() {
  return PUZZLES;
}
