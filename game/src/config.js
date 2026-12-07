// The Clockwork Lighthouse — tuning and content tables.
// 3 rooms, 8 puzzles, 8 inventory items, 12 hidden star shards,
// 12 Keeper's Log entries, 3 storm chores, 2 endings, 2 modes
// (a calm night and a Storm Night), 1 dawn deadline, and the
// Gearwind — a clockwork winding timing mini-game.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const SCENE_H = 556; // painted scene band (top)
export const DIALOGUE_Y = 556; // dialogue bar band
export const DIALOGUE_H = 84;
export const INVENTORY_Y = 640; // inventory strip band
export const INVENTORY_H = 80;

export const STEP = 1 / 60;
export const DAWN_SECONDS = 600; // 10 minutes of night to relight the lamp
export const STORM_SECONDS = 300; // Storm Night: 5 minutes, everything harder
export const PUZZLE_SCORE = 100;
export const SHARD_SCORE = 40;
export const LOG_SCORE = 15; // one Keeper's Log entry, read once
export const CAT_SCORE = 30;
export const CHORE_SCORE = 40;
export const WIND_SCORE = 25; // per perfect Gearwind wind
export const SIGNAL_BONUS = 50; // two flashes: the ships know the way home
export const SIGNAL_PENALTY = 25; // any other flash count: the ships hold off
export const TIME_BONUS_PER_SECOND = 1;
export const TIME_BONUS_CAP = 300;

// The two ways to play one night. Storm Night is the same rooms and the
// same puzzles, but the clock is halved, the shards have moved, the
// Gearwind spins faster, and every point is worth half as much again.
export const MODES = {
  calm: { name: 'Calm Night', seconds: DAWN_SECONDS, windSpeed: 150, multiplier: 1 },
  storm: { name: 'Storm Night', seconds: STORM_SECONDS, windSpeed: 240, multiplier: 1.5 },
};

// The Gearwind: relighting needs the gears aligned. Click when the gold
// mark crosses the notch at the top of the dial.
export const WIND_NEEDED = 3;
export const WIND_TOLERANCE_DEG = 20;
export const WIND_NOTCH_DEG = -90; // top of the dial
export const WIND_SPEED_START = 150; // degrees per second, calm night
export const WIND_SPEED_PER_HIT = 25;

// Keeper ranks, by final score before the Storm Night multiplier. A full
// calm night — 8 puzzles, 12 shards, 12 logs, the cat, 3 chores, 3
// perfect winds, a correct signal and a 247s time bonus — totals 1982.
export const RANKS = [
  { min: 1900, name: 'Master Keeper', blurb: 'The light never went out on your watch.' },
  { min: 1400, name: 'Journeyman Keeper', blurb: 'A steady hand on a stormy night.' },
  { min: 0, name: 'Apprentice Keeper', blurb: 'The lamp is lit — the rest is practice.' },
];

// The eight puzzle steps, in the order a first-time player meets them.
export const PUZZLES = [
  { id: 'key', name: 'Find the brass key' },
  { id: 'cabinet', name: 'Open the locked cabinet' },
  { id: 'valve', name: 'Free the stuck oil-drum valve' },
  { id: 'oil', name: 'Fill the oil can' },
  { id: 'fish', name: 'Catch a fish from the tide pool' },
  { id: 'gull', name: 'Trade the fish for the crank handle' },
  { id: 'mechanism', name: 'Repair the lamp mechanism' },
  { id: 'light', name: 'Light the lamp before dawn' },
];

// Inventory items. `glyph` is the little painted icon render.js draws.
export const ITEMS = {
  brassKey: { name: 'Brass Key', desc: 'Small, warm, smells of the sea.', glyph: 'key', color: '#e8b64c' },
  oilCan: { name: 'Oil Can', desc: 'Empty. It sloshes when it is full.', glyph: 'can', color: '#c96f4a' },
  matches: { name: 'Matches', desc: 'A tin of long matches. Keep them dry.', glyph: 'match', color: '#e8e3d3' },
  wrench: { name: 'Wrench', desc: 'Heavy, honest, good for stuck valves.', glyph: 'wrench', color: '#9aa5b1' },
  gear: { name: 'Brass Gear', desc: 'A toothed gear, still oiled from the bench.', glyph: 'gear', color: '#d9a441' },
  fish: { name: 'Silver Fish', desc: 'Still flopping. Somebody will want this.', glyph: 'fish', color: '#b8d4e8' },
  crankHandle: { name: 'Crank Handle', desc: 'Shiny. Fits the socket by the lamp.', glyph: 'crank', color: '#e8b64c' },
  shard: { name: 'Star Shard', desc: 'A fallen piece of the night sky. It hums.', glyph: 'shard', color: '#9fd8ff' },
};

// The twelve hidden star shards and where they hide — four in each room.
export const SHARDS = [
  { id: 'shard-window', room: 'lamp', label: 'A shard glints in the window frame.' },
  { id: 'shard-lens', room: 'lamp', label: 'A shard rests on the lens cloth.' },
  { id: 'shard-lantern', room: 'lamp', label: 'A shard hangs by the oil lantern.' },
  { id: 'shard-chart', room: 'lamp', label: 'A shard pins the coast chart to the wall.' },
  { id: 'shard-bench', room: 'workshop', label: 'A shard hides under the workbench.' },
  { id: 'shard-shelf', room: 'workshop', label: 'A shard sits between the jars on the shelf.' },
  { id: 'shard-clock', room: 'workshop', label: 'A shard ticks behind the gear wall clock.' },
  { id: 'shard-door', room: 'workshop', label: 'A shard waits by the shore door, like a goodbye.' },
  { id: 'shard-driftwood', room: 'shore', label: 'A shard is wedged in the driftwood.' },
  { id: 'shard-boat', room: 'shore', label: 'A shard gleams in the old rowboat.' },
  { id: 'shard-moon', room: 'shore', label: 'A shard hangs in the moonlight, high over the sea.' },
  { id: 'shard-wave', room: 'shore', label: 'A shard rides the wave-line where the sea meets the cliff.' },
];

// The twelve Keeper's Log entries — one line of lighthouse lore each,
// scattered through the rooms. Reading one pays +15 and is logged in
// the HUD. x/y/w/h are the hotspot rects, drawn with the 'log' glyph.
export const LOGS = [
  { id: 'log-window', room: 'lamp', x: 120, y: 60, w: 46, h: 46, label: "A log page, by the window", text: 'Oct 12 — The equinox gale took the north shutter. I nail, the sea un-nails. (+15)' },
  { id: 'log-lens', room: 'lamp', x: 1000, y: 330, w: 46, h: 46, label: 'A log page, by the lens', text: 'The lens was ground in 1911. It has outlasted four keepers and one war. (+15)' },
  { id: 'log-storm', room: 'lamp', x: 950, y: 120, w: 46, h: 46, label: 'A log page, storm rules', text: 'Storm rule: if the gulls come inland, the wind will follow within the hour. (+15)' },
  { id: 'log-keeper', room: 'lamp', x: 400, y: 470, w: 46, h: 46, label: "A log page, the keeper's creed", text: "A keeper's first duty is the light. The second is the log. The third is the cat. (+15)" },
  { id: 'log-bench', room: 'workshop', x: 380, y: 250, w: 46, h: 46, label: 'A log page, over the bench', text: "The bench still bears my grandfather's initials, carved the winter he kept the light alone. (+15)" },
  { id: 'log-drum', room: 'workshop', x: 920, y: 380, w: 46, h: 46, label: 'A log page, by the oil drum', text: 'Oil note: one drum lasts the winter if the lamp burns lean and the nights stay short. (+15)' },
  { id: 'log-cabinet', room: 'workshop', x: 1000, y: 80, w: 46, h: 46, label: 'A log page, over the cabinet', text: 'Cabinet inventory: 3 tins of matches, 1 spare wick, and a letter I never sent. (+15)' },
  { id: 'log-mat', room: 'workshop', x: 300, y: 440, w: 46, h: 46, label: 'A log page, by the doormat', text: 'The mat says WELCOME. The storm does not read. (+15)' },
  { id: 'log-tide', room: 'shore', x: 100, y: 420, w: 46, h: 46, label: 'A log page, by the tide pool', text: "Tide pools keep the sea's small change: crabs, anemones, and the odd silver fish. (+15)" },
  { id: 'log-gull', room: 'shore', x: 880, y: 320, w: 46, h: 46, label: 'A log page, under the gull', text: 'The grey gull has stolen eleven shiny things. I have counted. She denies everything. (+15)' },
  { id: 'log-sea', room: 'shore', x: 60, y: 300, w: 46, h: 46, label: 'A log page, facing the sea', text: 'Three freighters hold off the point tonight, waiting for a light that is not burning. (+15)' },
  { id: 'log-drift', room: 'shore', x: 860, y: 480, w: 46, h: 46, label: 'A log page, by the driftwood', text: 'Driftwood from ten winters. In summer I carve it. Tonight the lamp comes first. (+15)' },
];

// The three optional storm chores — small kindnesses that keep the night
// running. Each pays +40 and is logged in the Night Log (HUD + end screen).
export const CHORES = [
  { id: 'feed', name: 'Feed Miso', desc: 'Fill the cat bowl in the workshop.' },
  { id: 'polish', name: 'Polish the lens', desc: 'Buff the lamp lens with the cloth.' },
  { id: 'log', name: 'Log the passing ships', desc: 'Note the ships in the ship log.' },
];

// The two endings, by how much night is left when the lamp is lit.
export const ENDINGS = {
  early: { name: 'Master Keeper', line: 'lit with night to spare — the beam was sweeping before dawn.' },
  late: { name: 'Dawn Watch', line: 'lit at the last minute — dawn was breaking as the beam caught.' },
};

export const ROOM_NAMES = {
  lamp: 'Lamp Room',
  workshop: "Keeper's Workshop",
  shore: 'Cliff Shore',
};

export const TITLE_RULE =
  'Click things to look, pick things up, and use what you carry — relight the lamp before dawn. New: the Gearwind — click when the gold mark crosses the notch.';
