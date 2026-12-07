// Keyboard + mouse input. Translates canvas clicks into world actions:
// hotspots, inventory slots, navigation, and the title / end screens.
// The canvas is scaled to fit the window; all hit tests use 1280x720
// game coordinates.

import {
  DIALOGUE_H,
  DIALOGUE_Y,
  INVENTORY_H,
  INVENTORY_Y,
  VIEW_H,
  VIEW_W,
} from './config.js';
import {
  SCREENS,
  clickEmpty,
  clickHotspot,
  hotspotsFor,
  pointInHotspot,
  startGame,
} from './world.js';

export function createInput(canvas, state, hooks) {
  const input = {
    hover: null, // { kind: 'hotspot'|'item'|'nav'|'button', id } | null
    mouse: { x: 0, y: 0 },
  };

  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
      y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
    };
  }

  function hitTest(px, py) {
    if (state.screen === SCREENS.TITLE) {
      if (px >= 490 && px <= 790 && py >= 350 && py <= 410) return { kind: 'button', id: 'start' };
      if (px >= 490 && px <= 790 && py >= 424 && py <= 484) return { kind: 'button', id: 'storm' };
      return null;
    }
    if (state.screen === SCREENS.WIN || state.screen === SCREENS.LOSE) {
      if (px >= 490 && px <= 790 && py >= 636 && py <= 696) return { kind: 'button', id: 'again' };
      return null;
    }
    // Inventory strip. Slots are drawn at x = 100 + i * 84, 72 wide.
    if (py >= INVENTORY_Y && py <= INVENTORY_Y + INVENTORY_H) {
      const slot = Math.floor((px - 100) / 84);
      if (slot >= 0 && slot < state.inventory.length && px >= 100 + slot * 84 && px <= 100 + slot * 84 + 72) {
        return { kind: 'item', id: state.inventory[slot] };
      }
      return { kind: 'empty' };
    }
    // Dialogue bar: click to dismiss.
    if (py >= DIALOGUE_Y && py <= DIALOGUE_Y + DIALOGUE_H) return { kind: 'empty' };
    // Scene hotspots, topmost last.
    const spots = hotspotsFor(state);
    for (let i = spots.length - 1; i >= 0; i -= 1) {
      if (pointInHotspot(spots[i], px, py, state)) return { kind: 'hotspot', id: spots[i].id };
    }
    return { kind: 'empty' };
  }

  function handleClick(px, py) {
    // While the Gearwind runs, every click is a wind attempt.
    if (state.winding) {
      hooks.onWind(px, py);
      return;
    }
    const hit = hitTest(px, py);
    if (!hit) {
      if (state.screen === SCREENS.PLAY) {
        const r = clickEmpty(state);
        hooks.onSound(r.sound);
      }
      return;
    }
    if (hit.kind === 'button' && hit.id === 'start') {
      startGame(state, 'calm');
      hooks.onSound('pickup');
      hooks.onRain();
      return;
    }
    if (hit.kind === 'button' && hit.id === 'storm') {
      startGame(state, 'storm');
      hooks.onSound('pickup');
      hooks.onRain();
      return;
    }
    if (hit.kind === 'button' && hit.id === 'again') {
      hooks.onRestart();
      return;
    }
    if (hit.kind === 'item') {
      state.selected = state.selected === hit.id ? null : hit.id;
      hooks.onSound('click');
      return;
    }
    if (hit.kind === 'hotspot') {
      const result = clickHotspot(state, hit.id);
      if (result) {
        if (result.score) hooks.onScorePop(result.score, px, py);
        hooks.onSound(result.sound || 'click');
        if (result.room) hooks.onRoomChange();
      }
      return;
    }
    // Empty scene space.
    if (state.screen === SCREENS.PLAY) {
      const r = clickEmpty(state);
      hooks.onSound(r.sound);
    }
  }

  canvas.addEventListener('click', (event) => {
    const p = toGameCoords(event);
    handleClick(p.x, p.y);
  });

  canvas.addEventListener('mousemove', (event) => {
    const p = toGameCoords(event);
    input.mouse = p;
    input.hover = hitTest(p.x, p.y);
    canvas.style.cursor = input.hover && input.hover.kind !== 'empty' ? 'pointer' : 'default';
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'm' || event.key === 'M') hooks.onMute();
    if (event.key === 'p' || event.key === 'P') hooks.onPause();
    if (event.key === 'Escape') {
      if (state.winding) hooks.onCancelWind();
      else state.selected = null;
    }
    if (event.key === 'Enter' && state.screen === SCREENS.TITLE) {
      startGame(state);
      hooks.onRain();
    }
    if ((event.key === 'r' || event.key === 'R') && (state.screen === SCREENS.WIN || state.screen === SCREENS.LOSE)) {
      hooks.onRestart();
    }
    if (event.key >= '1' && event.key <= '8' && state.screen === SCREENS.PLAY) {
      const idx = Number(event.key) - 1;
      if (idx < state.inventory.length) {
        const id = state.inventory[idx];
        state.selected = state.selected === id ? null : id;
        hooks.onSound('click');
      }
    }
  });

  return input;
}
