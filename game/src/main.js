// The Clockwork Lighthouse — game loop, screens, scoring pops.
// Wires world.js + input.js + render.js + sound.js together. Nothing
// here talks to the network; the game runs from static files.

import { STEP, VIEW_H, VIEW_W } from './config.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { createSound } from './sound.js';
import { makeRng, range } from './random.js';
import {
  SCREENS,
  cancelWinding,
  clickHotspot,
  createWorld,
  resetGame,
  scoreBreakdown,
  tick,
  windAttempt,
  windTick,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const state = createWorld();
const sound = createSound();
const ui = { pops: [], paused: false };
let last = performance.now();
let elapsed = 0;

// Ambient sky: deterministic stars and fireflies from the seed.
function seedSky() {
  const rng = makeRng(state.seed);
  state.stars = [];
  for (let i = 0; i < 90; i += 1) {
    state.stars.push({
      x: range(rng, 0, VIEW_W),
      y: range(rng, 0, 420),
      r: range(rng, 0.6, 2.2),
      tw: range(rng, 0.5, 2),
      ph: range(rng, 0, Math.PI * 2),
    });
  }
  state.fireflies = [];
  for (let i = 0; i < 14; i += 1) {
    state.fireflies.push({
      x: range(rng, 60, VIEW_W - 60),
      y: range(rng, 380, 520),
      tw: range(rng, 0.8, 2),
      ph: range(rng, 0, Math.PI * 2),
    });
  }
}
seedSky();

// Screenshot staging (?shot=start|play|workshop|end) runs before the loop.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  import('./shots.js').then(({ stageShot }) => {
    const staged = stageShot(shot, state, sound);
    if (staged && staged.pops) {
      for (const p of staged.pops) ui.pops.push({ ...p, life: 1 });
    }
    seedSky();
    render(ctx, state, input, ui, 2.5);
  });
}

const input = createInput(canvas, state, {
  onSound: (name) => sound.play(name),
  onRain: () => sound.startRain(),
  onMute: () => {
    const muted = sound.toggleMute();
    state.dialogue = { speaker: 'Mara', text: muted ? 'Rain, muffled. (Sound off.)' : 'The rain is back. (Sound on.)' };
  },
  onPause: () => {
    if (state.screen === SCREENS.PLAY) ui.paused = !ui.paused;
  },
  onScorePop: (score, x, y) => {
    ui.pops.push({ text: score >= 0 ? `+${score}` : `${score}`, x, y, life: 1 });
  },
  onWind: (px, py) => {
    const r = windAttempt(state);
    if (!r) return;
    if (r.hit) {
      sound.play('fit');
      ui.pops.push({ text: `+${r.score}`, x: 640, y: 300, life: 1 });
      if (r.complete) {
        state.dialogue = { speaker: 'Mara', text: 'The gears catch — three perfect winds! The mechanism is whole again. Turn the lens and light it. (+100)' };
      } else {
        state.dialogue = { speaker: 'Mara', text: `One perfect wind! ${state.winding ? state.winding.hits : 0} of 3 — again, when the gold mark crosses the notch.` };
      }
    } else {
      sound.play('error');
      state.dialogue = { speaker: 'Mara', text: 'Too early — or too late. Watch the gold mark, and click just as it crosses the notch.' };
    }
  },
  onCancelWind: () => {
    cancelWinding(state);
    sound.play('click');
    state.dialogue = { speaker: 'Mara', text: 'Stepping away from the gears. The crank stays in my pack — I can wind again any time.' };
  },
  onRoomChange: () => {},
  onRestart: () => {
    const best = Math.max(state.best, scoreBreakdown(state).total);
    resetGame(state);
    state.best = best;
    seedSky();
    state.screen = SCREENS.TITLE;
  },
});

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  elapsed += dt;
  const t = elapsed;

  if (!ui.paused && state.screen === SCREENS.PLAY) {
    if (state.winding) windTick(state, dt);
    const ranOut = tick(state, dt);
    if (ranOut) {
      sound.play('lose');
      state.best = Math.max(state.best, scoreBreakdown(state).total);
    }
    if (state.screen === SCREENS.WIN) {
      state.best = Math.max(state.best, scoreBreakdown(state).total);
    }
  }
  // In screenshot mode (?shot=...), the staged score pop is part of the
  // photo: it does not fade, so it is still there when the capture lands.
  if (!shot) {
    for (const p of ui.pops) p.life -= dt * 0.7;
    ui.pops = ui.pops.filter((p) => p.life > 0);
  }

  render(ctx, state, input, ui, t);
  requestAnimationFrame(frame);
}

// Expose the world for play-testing from the console.
window.__lighthouse = { state, clickHotspot, windAttempt, SCREENS };
requestAnimationFrame(frame);
