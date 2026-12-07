// The Clockwork Lighthouse — all drawing, canvas 2D.
// Every scene is painted from code: gradients, shapes and a little
// geometry. No images, no network. Mara the keeper and Miso the cat
// are drawn in every room, so the screenshots always show a character.

import {
  DIALOGUE_H,
  DIALOGUE_Y,
  ENDINGS,
  INVENTORY_H,
  INVENTORY_Y,
  LOGS,
  MODES,
  ROOM_NAMES,
  SCENE_H,
  SHARDS,
  VIEW_H,
  VIEW_W,
} from './config.js';
import {
  SCREENS,
  failureReasons,
  hotspotRect,
  hotspotsFor,
  scoreBreakdown,
} from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const INK = '#f3ead8';
const MUTED = '#b8ad96';
const GOLD = '#e8b64c';
const TEAL = '#7fd4c1';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function star(ctx, x, y, r, fill) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    const rr = i % 2 === 0 ? r : r * 0.4;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ---- item / hotspot glyphs -----------------------------------------------

function glyph(ctx, kind, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, s * 0.08);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  switch (kind) {
    case 'key': {
      ctx.beginPath();
      ctx.arc(-s * 0.25, 0, s * 0.28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(s * 0.55, 0);
      ctx.moveTo(s * 0.35, 0);
      ctx.lineTo(s * 0.35, s * 0.22);
      ctx.moveTo(s * 0.55, 0);
      ctx.lineTo(s * 0.55, s * 0.22);
      ctx.stroke();
      break;
    }
    case 'can': {
      ctx.beginPath();
      ctx.moveTo(-s * 0.3, -s * 0.1);
      ctx.lineTo(-s * 0.3, s * 0.35);
      ctx.lineTo(s * 0.3, s * 0.35);
      ctx.lineTo(s * 0.3, s * 0.05);
      ctx.lineTo(s * 0.05, -s * 0.1);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s * 0.05, -s * 0.1);
      ctx.lineTo(s * 0.45, -s * 0.4);
      ctx.stroke();
      break;
    }
    case 'match': {
      ctx.beginPath();
      ctx.moveTo(0, s * 0.4);
      ctx.lineTo(0, -s * 0.3);
      ctx.stroke();
      circle(ctx, 0, -s * 0.38, s * 0.14, color);
      break;
    }
    case 'wrench': {
      ctx.beginPath();
      ctx.arc(0, -s * 0.25, s * 0.26, Math.PI * 0.6, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, s * 0.45);
      ctx.stroke();
      break;
    }
    case 'gear': {
      for (let i = 0; i < 8; i += 1) {
        const a = (i * Math.PI) / 4;
        ctx.save();
        ctx.rotate(a);
        ctx.fillRect(-s * 0.07, -s * 0.5, s * 0.14, s * 0.2);
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.3, 0, Math.PI * 2);
      ctx.stroke();
      circle(ctx, 0, 0, s * 0.1, color);
      break;
    }
    case 'fish': {
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.4, s * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-s * 0.35, 0);
      ctx.lineTo(-s * 0.6, -s * 0.2);
      ctx.lineTo(-s * 0.6, s * 0.2);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'crank': {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s * 0.2, 0);
      ctx.lineTo(s * 0.45, 0);
      ctx.lineTo(s * 0.45, s * 0.35);
      ctx.stroke();
      circle(ctx, s * 0.45, s * 0.4, s * 0.08, color);
      break;
    }
    case 'shard': {
      star(ctx, 0, 0, s * 0.45, color);
      break;
    }
    case 'lamp': {
      ctx.beginPath();
      ctx.moveTo(-s * 0.25, s * 0.35);
      ctx.lineTo(-s * 0.25, -s * 0.1);
      ctx.lineTo(s * 0.25, -s * 0.1);
      ctx.lineTo(s * 0.25, s * 0.35);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.35, -s * 0.1);
      ctx.lineTo(s * 0.35, -s * 0.1);
      ctx.stroke();
      break;
    }
    case 'cat': {
      ctx.beginPath();
      ctx.ellipse(0, s * 0.15, s * 0.42, s * 0.25, 0, 0, Math.PI * 2);
      ctx.fill();
      circle(ctx, s * 0.3, -s * 0.05, s * 0.2, color);
      ctx.beginPath();
      ctx.moveTo(s * 0.18, -s * 0.2);
      ctx.lineTo(s * 0.22, -s * 0.42);
      ctx.lineTo(s * 0.32, -s * 0.22);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'window': {
      ctx.strokeRect(-s * 0.3, -s * 0.4, s * 0.6, s * 0.8);
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.4);
      ctx.lineTo(0, s * 0.4);
      ctx.moveTo(-s * 0.3, 0);
      ctx.lineTo(s * 0.3, 0);
      ctx.stroke();
      break;
    }
    case 'box': {
      ctx.strokeRect(-s * 0.3, -s * 0.35, s * 0.6, s * 0.7);
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.35);
      ctx.lineTo(0, s * 0.35);
      ctx.stroke();
      circle(ctx, s * 0.05, 0, s * 0.09, color);
      break;
    }
    case 'mat': {
      ctx.strokeRect(-s * 0.45, -s * 0.2, s * 0.9, s * 0.4);
      ctx.beginPath();
      ctx.moveTo(-s * 0.3, 0);
      ctx.lineTo(s * 0.3, 0);
      ctx.stroke();
      break;
    }
    case 'bench': {
      ctx.beginPath();
      ctx.moveTo(-s * 0.45, -s * 0.1);
      ctx.lineTo(s * 0.45, -s * 0.1);
      ctx.moveTo(-s * 0.35, -s * 0.1);
      ctx.lineTo(-s * 0.35, s * 0.35);
      ctx.moveTo(s * 0.35, -s * 0.1);
      ctx.lineTo(s * 0.35, s * 0.35);
      ctx.stroke();
      break;
    }
    case 'oil': {
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.25, s * 0.32, s * 0.1, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.32, -s * 0.25);
      ctx.lineTo(-s * 0.32, s * 0.3);
      ctx.moveTo(s * 0.32, -s * 0.25);
      ctx.lineTo(s * 0.32, s * 0.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, s * 0.3, s * 0.32, s * 0.1, 0, 0, Math.PI);
      ctx.stroke();
      break;
    }
    case 'pool': {
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.45, s * 0.22, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.25, 0);
      ctx.quadraticCurveTo(0, -s * 0.15, s * 0.25, 0);
      ctx.stroke();
      break;
    }
    case 'bird': {
      ctx.beginPath();
      ctx.moveTo(-s * 0.4, 0);
      ctx.quadraticCurveTo(-s * 0.15, -s * 0.3, 0, 0);
      ctx.quadraticCurveTo(s * 0.15, -s * 0.3, s * 0.4, 0);
      ctx.stroke();
      break;
    }
    case 'wood': {
      ctx.beginPath();
      ctx.moveTo(-s * 0.45, s * 0.1);
      ctx.quadraticCurveTo(0, -s * 0.2, s * 0.45, s * 0.05);
      ctx.moveTo(0, -s * 0.05);
      ctx.lineTo(s * 0.1, -s * 0.35);
      ctx.stroke();
      break;
    }
    case 'boat': {
      ctx.beginPath();
      ctx.moveTo(-s * 0.45, 0);
      ctx.lineTo(s * 0.45, 0);
      ctx.lineTo(s * 0.3, s * 0.3);
      ctx.lineTo(-s * 0.3, s * 0.3);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -s * 0.4);
      ctx.stroke();
      break;
    }
    case 'stairs': {
      ctx.beginPath();
      for (let i = 0; i < 3; i += 1) {
        ctx.moveTo(-s * 0.4 + i * s * 0.27, s * 0.3 - i * s * 0.2);
        ctx.lineTo(-s * 0.13 + i * s * 0.27, s * 0.3 - i * s * 0.2);
        ctx.lineTo(-s * 0.13 + i * s * 0.27, s * 0.1 - i * s * 0.2);
      }
      ctx.stroke();
      break;
    }
    case 'door': {
      ctx.strokeRect(-s * 0.28, -s * 0.4, s * 0.56, s * 0.8);
      circle(ctx, s * 0.14, 0, s * 0.07, color);
      break;
    }
    case 'bowl': {
      ctx.beginPath();
      ctx.moveTo(-s * 0.4, -s * 0.1);
      ctx.lineTo(s * 0.4, -s * 0.1);
      ctx.lineTo(s * 0.25, s * 0.3);
      ctx.lineTo(-s * 0.25, s * 0.3);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.2, -s * 0.2);
      ctx.lineTo(s * 0.2, -s * 0.2);
      ctx.stroke();
      break;
    }
    case 'cloth': {
      ctx.beginPath();
      ctx.moveTo(-s * 0.4, -s * 0.25);
      ctx.lineTo(s * 0.4, -s * 0.25);
      ctx.lineTo(s * 0.3, s * 0.25);
      ctx.lineTo(-s * 0.3, s * 0.25);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.4, 0);
      ctx.lineTo(s * 0.4, 0);
      ctx.stroke();
      break;
    }
    case 'log': {
      ctx.strokeRect(-s * 0.35, -s * 0.3, s * 0.7, s * 0.6);
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.3);
      ctx.lineTo(0, s * 0.3);
      ctx.moveTo(-s * 0.2, -s * 0.15);
      ctx.lineTo(-s * 0.08, -s * 0.15);
      ctx.moveTo(-s * 0.2, 0.05 * s);
      ctx.lineTo(-s * 0.08, 0.05 * s);
      ctx.stroke();
      break;
    }
    default: {
      circle(ctx, 0, 0, s * 0.12, color);
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.32, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

// ---- characters ----------------------------------------------------------

function drawMara(ctx, x, y, s, t) {
  const bob = Math.sin(t * 2) * 2;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(s, s);
  // Cloak.
  ctx.fillStyle = '#3d5a80';
  ctx.beginPath();
  ctx.moveTo(0, -46);
  ctx.quadraticCurveTo(14, -30, 18, 0);
  ctx.lineTo(-18, 0);
  ctx.quadraticCurveTo(-14, -30, 0, -46);
  ctx.closePath();
  ctx.fill();
  // Head + hat.
  circle(ctx, 0, -52, 11, '#f2c9a0');
  ctx.fillStyle = '#2b3a55';
  ctx.beginPath();
  ctx.moveTo(-14, -58);
  ctx.lineTo(14, -58);
  ctx.lineTo(8, -74);
  ctx.lineTo(-8, -74);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-18, -60, 36, 4);
  // Lantern in hand.
  ctx.fillStyle = GOLD;
  ctx.fillRect(14, -26, 10, 14);
  ctx.strokeStyle = '#8a6d2f';
  ctx.lineWidth = 2;
  ctx.strokeRect(14, -26, 10, 14);
  ctx.fillStyle = 'rgba(232,182,76,0.25)';
  ctx.beginPath();
  ctx.arc(19, -19, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMiso(ctx, x, y, s, t) {
  const breathe = Math.sin(t * 1.5) * 1.5;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // Sleeping cat: cinnamon swirl.
  ctx.fillStyle = '#d98a4b';
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 16 + breathe, 0, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, 26, -8, 13, '#d98a4b');
  ctx.fillStyle = '#d98a4b';
  ctx.beginPath();
  ctx.moveTo(16, -18);
  ctx.lineTo(19, -30);
  ctx.lineTo(26, -19);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(28, -19);
  ctx.lineTo(32, -30);
  ctx.lineTo(38, -19);
  ctx.closePath();
  ctx.fill();
  // Tail curl.
  ctx.strokeStyle = '#d98a4b';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-24, 4, 12, Math.PI * 0.3, Math.PI * 1.6);
  ctx.stroke();
  // Closed eye + whiskers.
  ctx.strokeStyle = '#5a3a22';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(28, -8, 3, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawGull(ctx, x, y, s, t) {
  const bob = Math.sin(t * 3) * 3;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(s, s);
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath();
  ctx.ellipse(0, 0, 30, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, 26, -12, 11, '#e8e8e8');
  ctx.fillStyle = '#f2a541';
  ctx.beginPath();
  ctx.moveTo(34, -12);
  ctx.lineTo(48, -8);
  ctx.lineTo(34, -6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#222';
  circle(ctx, 29, -14, 2, '#222');
  ctx.fillStyle = '#b8c4cc';
  ctx.beginPath();
  ctx.ellipse(-6, -8, 22, 8, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- rooms ---------------------------------------------------------------

function paintNightSky(ctx, t, stars) {
  const g = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  g.addColorStop(0, '#0b1026');
  g.addColorStop(0.6, '#1b2a4a');
  g.addColorStop(1, '#2c3e5e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, SCENE_H);
  for (const st of stars) {
    const tw = 0.5 + 0.5 * Math.sin(t * st.tw + st.ph);
    ctx.globalAlpha = 0.35 + 0.65 * tw;
    circle(ctx, st.x, st.y, st.r, '#f3ead8');
  }
  ctx.globalAlpha = 1;
}

function paintRain(ctx, t) {
  ctx.save();
  ctx.strokeStyle = 'rgba(180,200,230,0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 40; i += 1) {
    const x = ((i * 173 + t * 220) % (VIEW_W + 40)) - 20;
    const y = ((i * 97 + t * 520) % (SCENE_H + 40)) - 20;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 6, y + 18);
    ctx.stroke();
  }
  ctx.restore();
}

// Storm clouds drifting across a band of sky, with pale bellies.
function paintClouds(ctx, t, top, bottom) {
  ctx.save();
  for (let i = 0; i < 6; i += 1) {
    const x = ((i * 320 + t * (14 + i * 3)) % (VIEW_W + 360)) - 180;
    const y = top + (i % 3) * ((bottom - top) / 3) + 18;
    ctx.fillStyle = 'rgba(24,30,52,0.9)';
    ctx.beginPath();
    ctx.ellipse(x, y, 130, 34, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 70, y + 10, 90, 26, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 80, y + 12, 80, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(120,140,180,0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y + 18, 120, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Distant ships on a sea horizon, riding lights in the dark.
function paintDistantShips(ctx, t, horizonY) {
  ctx.save();
  const ships = [
    { x: 180, s: 1.0, ph: 0 },
    { x: 560, s: 0.7, ph: 2 },
    { x: 980, s: 1.2, ph: 4 },
  ];
  for (const sh of ships) {
    const bob = Math.sin(t * 0.8 + sh.ph) * 2;
    const x = sh.x;
    const y = horizonY + bob;
    ctx.fillStyle = '#0a1220';
    ctx.beginPath();
    ctx.moveTo(x - 34 * sh.s, y);
    ctx.lineTo(x + 34 * sh.s, y);
    ctx.lineTo(x + 24 * sh.s, y + 12 * sh.s);
    ctx.lineTo(x - 24 * sh.s, y + 12 * sh.s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0a1220';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 26 * sh.s);
    ctx.stroke();
    circle(ctx, x, y - 28 * sh.s, 3, '#ffe89a');
    circle(ctx, x - 26 * sh.s, y - 2, 2.5, '#ffe89a');
    circle(ctx, x + 26 * sh.s, y - 2, 2.5, '#ff9a7a');
  }
  ctx.restore();
}

// Gulls flying across the sky — small white chevrons.
function paintFlyingGulls(ctx, t) {
  ctx.save();
  ctx.strokeStyle = 'rgba(232,232,232,0.85)';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i += 1) {
    const x = ((i * 370 + t * (26 + i * 6)) % (VIEW_W + 120)) - 60;
    const y = 70 + i * 38 + Math.sin(t * 2 + i * 2) * 8;
    const flap = Math.sin(t * 6 + i) * 5;
    ctx.beginPath();
    ctx.moveTo(x - 12, y - flap);
    ctx.quadraticCurveTo(x, y + 4, x, y);
    ctx.quadraticCurveTo(x, y + 4, x + 12, y - flap);
    ctx.stroke();
  }
  ctx.restore();
}

// A lightning flash, every few seconds, brief and deterministic.
function paintLightning(ctx, t) {
  const cycle = t % 9;
  if (cycle < 0.16) {
    ctx.save();
    ctx.fillStyle = `rgba(220,230,255,${0.14 * (1 - cycle / 0.16)})`;
    ctx.fillRect(0, 0, VIEW_W, SCENE_H);
    ctx.restore();
  }
}

function paintLampRoom(ctx, state, t) {
  paintNightSky(ctx, t, state.stars);
  paintClouds(ctx, t, 20, 150);
  paintFlyingGulls(ctx, t);
  paintLightning(ctx, t);
  // Floor.
  ctx.fillStyle = '#4a3524';
  ctx.fillRect(0, 470, VIEW_W, 86);
  ctx.fillStyle = '#5a4230';
  for (let x = 0; x < VIEW_W; x += 90) ctx.fillRect(x, 470, 2, 86);
  // Round storm window — through it: sea, ships, storm clouds.
  ctx.save();
  ctx.beginPath();
  ctx.arc(165, 225, 105, 0, Math.PI * 2);
  ctx.clip();
  const wg = ctx.createLinearGradient(0, 120, 0, 330);
  wg.addColorStop(0, '#1b2a4a');
  wg.addColorStop(0.55, '#2c3e5e');
  wg.addColorStop(0.56, '#1d3a55');
  wg.addColorStop(1, '#0e2237');
  ctx.fillStyle = wg;
  ctx.fillRect(60, 120, 210, 210);
  paintClouds(ctx, t, 130, 190);
  paintDistantShips(ctx, t, 268);
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.arc(165, 225, 105, 0, Math.PI * 2);
  ctx.strokeStyle = '#8a6d2f';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(60, 225);
  ctx.lineTo(270, 225);
  ctx.moveTo(165, 120);
  ctx.lineTo(165, 330);
  ctx.strokeStyle = '#8a6d2f';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
  paintRain(ctx, t);
  // Wall chart of the coast, with ship pins waiting on the light.
  ctx.save();
  ctx.fillStyle = '#e8dfc8';
  roundRect(ctx, 1120, 80, 130, 150, 6);
  ctx.fill();
  ctx.strokeStyle = '#8a6d2f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = '#3a5a7a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(1130, 190);
  ctx.quadraticCurveTo(1180, 150, 1240, 185);
  ctx.stroke();
  ctx.fillStyle = '#3a5a7a';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('THE POINT', 1132, 100);
  circle(ctx, 1150, 175, 4, '#c96f4a');
  circle(ctx, 1200, 165, 4, '#c96f4a');
  circle(ctx, 1230, 195, 4, '#c96f4a');
  ctx.fillStyle = '#c96f4a';
  ctx.font = '10px sans-serif';
  ctx.fillText('3 ships wait', 1132, 220);
  ctx.restore();
  // Hanging oil lantern by the stairs.
  ctx.save();
  ctx.strokeStyle = '#8a6d2f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(300, 60);
  ctx.lineTo(300, 92);
  ctx.stroke();
  ctx.fillStyle = 'rgba(232,182,76,0.2)';
  ctx.beginPath();
  ctx.arc(300, 110, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.fillRect(292, 96, 16, 26);
  ctx.strokeStyle = '#8a6d2f';
  ctx.strokeRect(292, 96, 16, 26);
  ctx.restore();
  // The great lamp.
  const lit = state.flags.lampLit;
  if (lit) {
    const beam = ctx.createLinearGradient(640, 200, 1280, 120);
    beam.addColorStop(0, 'rgba(255,230,150,0.55)');
    beam.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(640, 170);
    ctx.lineTo(1280, 40);
    ctx.lineTo(1280, 260);
    ctx.lineTo(640, 230);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#3a3f4a';
  ctx.fillRect(600, 330, 80, 140);
  ctx.fillStyle = lit ? '#ffe89a' : '#6a707c';
  ctx.beginPath();
  ctx.arc(640, 210, 78, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = lit ? '#fff6c9' : '#4a505c';
  ctx.beginPath();
  ctx.arc(640, 210, 52, 0, Math.PI * 2);
  ctx.fill();
  // Lens cloth + Miso.
  ctx.fillStyle = '#e8e3d3';
  ctx.beginPath();
  ctx.ellipse(955, 455, 110, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  drawMiso(ctx, 955, 440, 1.1, t);
  // The spare lens cloth, folded on the rail — for polishing the lens.
  ctx.fillStyle = state.choresDone.has('polish') ? '#f3ead8' : '#cfc8b2';
  ctx.beginPath();
  ctx.moveTo(1090, 400);
  ctx.lineTo(1190, 400);
  ctx.lineTo(1180, 440);
  ctx.lineTo(1100, 440);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a6d2f';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (state.choresDone.has('polish')) {
    ctx.fillStyle = 'rgba(255,246,201,0.5)';
    ctx.beginPath();
    ctx.arc(1140, 420, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  // The ship's log on its stand.
  ctx.fillStyle = '#5a4028';
  ctx.fillRect(322, 480, 8, 60);
  ctx.fillRect(286, 480, 80, 8);
  ctx.fillStyle = '#e8dfc8';
  ctx.beginPath();
  ctx.moveTo(288, 482);
  ctx.lineTo(366, 482);
  ctx.lineTo(356, 458);
  ctx.lineTo(298, 458);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(327, 482);
  ctx.lineTo(327, 460);
  ctx.stroke();
  // Crank socket.
  ctx.fillStyle = '#2c2f38';
  ctx.fillRect(748, 320, 60, 60);
  ctx.strokeStyle = state.flags.crankFitted ? GOLD : '#8a6d2f';
  ctx.lineWidth = 3;
  ctx.strokeRect(748, 320, 60, 60);
  if (state.flags.crankFitted) {
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(778, 350, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(794, 350);
    ctx.lineTo(812, 350);
    ctx.lineTo(812, 372);
    ctx.stroke();
  }
  // Stairs down.
  ctx.fillStyle = '#6b4f33';
  for (let i = 0; i < 4; i += 1) ctx.fillRect(40, 500 - i * 12, 150 - i * 20, 10);
  drawMara(ctx, 420, 470, 1.9, t);
}

function paintWorkshop(ctx, state, t) {
  const g = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  g.addColorStop(0, '#5a3d24');
  g.addColorStop(1, '#3a2a1a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, SCENE_H);
  ctx.fillStyle = '#6b4a2e';
  for (let x = 0; x < VIEW_W; x += 110) ctx.fillRect(x, 0, 4, SCENE_H);
  ctx.fillStyle = '#4a3524';
  ctx.fillRect(0, 470, VIEW_W, 86);
  // Small storm window — rain, sea, a ship's light.
  ctx.save();
  ctx.fillStyle = '#0e1a33';
  roundRect(ctx, 60, 150, 130, 170, 8);
  ctx.fill();
  ctx.strokeStyle = '#8a6d2f';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.save();
  roundRect(ctx, 60, 150, 130, 170, 8);
  ctx.clip();
  ctx.fillStyle = '#1b2a4a';
  ctx.fillRect(60, 150, 130, 90);
  ctx.fillStyle = '#1d3a55';
  ctx.fillRect(60, 240, 130, 80);
  paintDistantShips(ctx, t, 250);
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(125, 150);
  ctx.lineTo(125, 320);
  ctx.moveTo(60, 235);
  ctx.lineTo(190, 235);
  ctx.strokeStyle = '#8a6d2f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  // Shelves with jars and tins above the bench.
  ctx.fillStyle = '#6b4f33';
  ctx.fillRect(420, 120, 300, 10);
  ctx.fillRect(420, 210, 300, 10);
  const jarColors = ['#7fae8a', '#c9a227', '#b87a4a', '#7fa8c9', '#a87fa8'];
  for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = jarColors[i];
    ctx.fillRect(440 + i * 58, 82, 34, 38);
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(446 + i * 58, 74, 22, 8);
  }
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = jarColors[(i + 2) % 5];
    ctx.fillRect(450 + i * 62, 172, 30, 38);
  }
  // Wall clock with brass gears.
  ctx.save();
  ctx.translate(900, 110);
  ctx.fillStyle = '#e8dfc8';
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a6d2f';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.save();
  ctx.rotate(t * 0.2);
  glyph(ctx, 'gear', 0, 0, 40, '#c9a227');
  ctx.restore();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -28);
  ctx.moveTo(0, 0);
  ctx.lineTo(20, 8);
  ctx.stroke();
  ctx.restore();
  // Miso's bowl by the door — for the feed-the-cat chore.
  ctx.save();
  ctx.fillStyle = state.choresDone.has('feed') ? '#c96f4a' : '#8a6d42';
  ctx.beginPath();
  ctx.moveTo(250, 500);
  ctx.lineTo(350, 500);
  ctx.lineTo(335, 530);
  ctx.lineTo(265, 530);
  ctx.closePath();
  ctx.fill();
  if (!state.choresDone.has('feed')) {
    ctx.fillStyle = '#e8e3d3';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EMPTY', 300, 522);
    ctx.textAlign = 'left';
  } else {
    ctx.fillStyle = '#e8b64c';
    circle(ctx, 285, 512, 5, '#e8b64c');
    circle(ctx, 305, 516, 5, '#e8b64c');
    circle(ctx, 320, 510, 5, '#e8b64c');
  }
  ctx.restore();
  // Cabinet.
  ctx.fillStyle = state.flags.cabinetOpen ? '#7a5a38' : '#5a4028';
  ctx.fillRect(980, 130, 190, 340);
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 4;
  ctx.strokeRect(980, 130, 190, 340);
  ctx.beginPath();
  ctx.moveTo(1075, 130);
  ctx.lineTo(1075, 470);
  ctx.stroke();
  if (state.flags.cabinetOpen) {
    ctx.fillStyle = '#2c2114';
    ctx.fillRect(990, 150, 170, 300);
    ctx.fillStyle = GOLD;
    ctx.font = '16px sans-serif';
    ctx.fillText('empty shelves', 1000, 300);
  } else {
    circle(ctx, 1062, 300, 8, GOLD);
  }
  // Workbench.
  ctx.fillStyle = '#8a6d42';
  ctx.fillRect(420, 400, 300, 26);
  ctx.fillStyle = '#6b4f33';
  ctx.fillRect(440, 426, 18, 60);
  ctx.fillRect(682, 426, 18, 60);
  if (!state.flags.gearTaken) {
    ctx.save();
    ctx.translate(500, 385);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 4;
    glyph(ctx, 'gear', 0, 0, 44, GOLD);
    ctx.restore();
  }
  if (!state.flags.wrenchTaken) {
    ctx.save();
    ctx.translate(600, 385);
    glyph(ctx, 'wrench', 0, 0, 44, '#c8ccd2');
    ctx.restore();
  }
  // Oil drum.
  ctx.fillStyle = '#4a5a6a';
  ctx.beginPath();
  ctx.ellipse(825, 390, 65, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(760, 390, 130, 120);
  ctx.fillStyle = '#3a4856';
  ctx.fillRect(760, 440, 130, 10);
  ctx.fillStyle = state.flags.drumOpen ? GOLD : '#c96f4a';
  circle(ctx, 825, 385, 10, state.flags.drumOpen ? GOLD : '#c96f4a');
  // Doormat.
  ctx.fillStyle = '#7a5a38';
  roundRect(ctx, 90, 470, 170, 60, 8);
  ctx.fill();
  ctx.fillStyle = '#e8e3d3';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WELCOME', 175, 505);
  ctx.textAlign = 'left';
  // Door to shore.
  ctx.fillStyle = '#5a4028';
  ctx.fillRect(1090, 430, 150, 126);
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 4;
  ctx.strokeRect(1090, 430, 150, 126);
  circle(ctx, 1110, 495, 7, GOLD);
  // Stairs up.
  ctx.fillStyle = '#6b4f33';
  for (let i = 0; i < 4; i += 1) ctx.fillRect(40, 130 - i * 0, 150, 0);
  ctx.fillStyle = '#6b4f33';
  for (let i = 0; i < 4; i += 1) ctx.fillRect(40 + i * 12, 60 + i * 16, 130 - i * 12, 10);
  drawMara(ctx, 330, 470, 1.9, t);
}

function paintShore(ctx, state, t) {
  paintNightSky(ctx, t, state.stars);
  paintClouds(ctx, t, 20, 120);
  paintFlyingGulls(ctx, t);
  paintLightning(ctx, t);
  // Moon.
  circle(ctx, 1120, 110, 46, '#f3ead8');
  circle(ctx, 1105, 100, 10, '#d8cdb2');
  circle(ctx, 1135, 125, 7, '#d8cdb2');
  // Sea.
  const sea = ctx.createLinearGradient(0, 300, 0, SCENE_H);
  sea.addColorStop(0, '#1d3a55');
  sea.addColorStop(1, '#0e2237');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 300, VIEW_W, 256);
  ctx.strokeStyle = 'rgba(200,220,240,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const y = 330 + i * 42;
    ctx.beginPath();
    for (let x = 0; x < VIEW_W; x += 40) {
      ctx.lineTo(x, y + Math.sin(t * 1.5 + x / 90 + i) * 4);
    }
    ctx.stroke();
  }
  // Distant ships riding lights on the horizon.
  paintDistantShips(ctx, t, 318);
  // Cliffs / sand.
  ctx.fillStyle = '#3a3a44';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.lineTo(300, 430);
  ctx.lineTo(700, 470);
  ctx.lineTo(1000, 440);
  ctx.lineTo(1280, 480);
  ctx.lineTo(1280, 556);
  ctx.lineTo(0, 556);
  ctx.closePath();
  ctx.fill();
  // Tide pool.
  ctx.fillStyle = '#2c5a7a';
  ctx.beginPath();
  ctx.ellipse(310, 460, 130, 42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7fd4c1';
  ctx.lineWidth = 3;
  ctx.stroke();
  if (!state.flags.fishCaught) {
    ctx.save();
    ctx.translate(310 + Math.sin(t * 2) * 20, 455);
    glyph(ctx, 'fish', 0, 0, 46, '#b8d4e8');
    ctx.restore();
  }
  // Gull nest on a rock.
  ctx.fillStyle = '#55555f';
  ctx.beginPath();
  ctx.ellipse(995, 250, 110, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b4f33';
  ctx.beginPath();
  ctx.ellipse(995, 215, 80, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  drawGull(ctx, 995, 185, 1, t);
  if (!state.flags.gullFed) {
    ctx.save();
    ctx.translate(1040, 210);
    glyph(ctx, 'crank', 0, 0, 36, GOLD);
    ctx.restore();
  }
  // Driftwood.
  ctx.strokeStyle = '#c9b896';
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(620, 480);
  ctx.quadraticCurveTo(700, 450, 800, 478);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(700, 460);
  ctx.lineTo(720, 420);
  ctx.stroke();
  // Rowboat.
  ctx.fillStyle = '#7a4a3a';
  ctx.beginPath();
  ctx.moveTo(1080, 470);
  ctx.lineTo(1250, 470);
  ctx.lineTo(1220, 510);
  ctx.lineTo(1110, 510);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a352a';
  ctx.fillRect(1130, 460, 90, 8);
  drawMara(ctx, 520, 470, 1.9, t);
  paintRain(ctx, t);
}

// ---- HUD, dialogue, inventory --------------------------------------------

function drawHud(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,14,28,0.72)';
  roundRect(ctx, 16, 12, 1248, 46, 10);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Score ${state.score}`, 32, 42);
  ctx.fillStyle = MUTED;
  ctx.font = '17px sans-serif';
  ctx.fillText(`Puzzles ${state.solved.size}/8`, 195, 42);
  ctx.fillText(`Shards ${state.shardsFound.size}/${SHARDS.length}`, 305, 42);
  ctx.fillText(`Logs ${state.logsFound.size}/${LOGS.length}`, 430, 42);
  ctx.fillText(`Chores ${state.choresDone.size}/3`, 530, 42);
  ctx.fillText(state.mode === 'storm' ? 'Storm ×1.5' : 'Calm night', 635, 42);
  if (state.signalPhase) {
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(`Flashes ${state.signalPhase.flashes} — click the window`, 745, 42);
  } else {
    ctx.fillStyle = MUTED;
    ctx.font = '17px sans-serif';
    ctx.fillText(ROOM_NAMES[state.room], 745, 42);
  }
  const mins = Math.floor(Math.max(0, state.timeLeft) / 60);
  const secs = Math.floor(Math.max(0, state.timeLeft) % 60);
  const low = state.timeLeft < 120 && !state.flags.lampLit;
  ctx.fillStyle = low ? '#ff9a7a' : INK;
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(state.flags.lampLit ? 'Lamp lit!' : `Dawn in ${mins}:${String(secs).padStart(2, '0')}`, 1248, 42);
  ctx.textAlign = 'left';
  ctx.restore();
}

function drawDialogue(ctx, state) {
  ctx.save();
  ctx.fillStyle = '#141a2e';
  ctx.fillRect(0, DIALOGUE_Y, VIEW_W, DIALOGUE_H);
  ctx.strokeStyle = '#3a4666';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, DIALOGUE_Y);
  ctx.lineTo(VIEW_W, DIALOGUE_Y);
  ctx.stroke();
  if (state.dialogue) {
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(state.dialogue.speaker, 32, DIALOGUE_Y + 28);
    ctx.fillStyle = INK;
    ctx.font = '18px sans-serif';
    const lines = wrapText(ctx, state.dialogue.text, VIEW_W - 64);
    lines.slice(0, 2).forEach((line, i) => ctx.fillText(line, 32, DIALOGUE_Y + 56 + i * 24));
  } else {
    ctx.fillStyle = MUTED;
    ctx.font = 'italic 17px sans-serif';
    ctx.fillText('Click something in the scene — or an object in your pack, then a hotspot.', 32, DIALOGUE_Y + 48);
  }
  ctx.restore();
}

function drawInventory(ctx, state, input) {
  ctx.save();
  ctx.fillStyle = '#0e1424';
  ctx.fillRect(0, INVENTORY_Y, VIEW_W, INVENTORY_H);
  ctx.strokeStyle = '#3a4666';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, INVENTORY_Y);
  ctx.lineTo(VIEW_W, INVENTORY_Y);
  ctx.stroke();
  ctx.fillStyle = MUTED;
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('PACK', 32, INVENTORY_Y + 24);
  if (state.inventory.length === 0) {
    ctx.fillStyle = MUTED;
    ctx.font = '15px sans-serif';
    ctx.fillText('Empty — click things in the scene to pick them up.', 100, INVENTORY_Y + 48);
  }
  state.inventory.forEach((id, i) => {
    const x = 100 + i * 84;
    const y = INVENTORY_Y + 8;
    const selected = state.selected === id;
    ctx.fillStyle = selected ? '#2c3e5e' : '#1a2340';
    roundRect(ctx, x, y, 72, 64, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? GOLD : '#3a4666';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    const item = { brassKey: 'key', oilCan: 'can', matches: 'match', wrench: 'wrench', gear: 'gear', fish: 'fish', crankHandle: 'crank', shard: 'shard' }[id];
    ctx.save();
    ctx.translate(x + 36, y + 26);
    glyph(ctx, item, 0, 0, 34, selected ? GOLD : '#e8e3d3');
    ctx.restore();
    ctx.fillStyle = selected ? GOLD : INK;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(id === 'brassKey' ? 'Key' : id === 'oilCan' ? 'Oil can' : id === 'crankHandle' ? 'Crank' : id === 'shard' ? 'Shard' : id.charAt(0).toUpperCase() + id.slice(1), x + 36, y + 56);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = MUTED;
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('Click an object to select it, then click where it goes.  Keys 1–8 select · M mute · P pause', VIEW_W - 24, INVENTORY_Y + 48);
  ctx.textAlign = 'left';
  ctx.restore();
}

function drawHotspotMarkers(ctx, state, input, t) {
  const spots = hotspotsFor(state);
  for (const h of spots) {
    if (h.nav) continue; // navigation arrows are drawn as signs, not rings
    const r = hotspotRect(h, state);
    // Marker rides near the top of the hotspot rect, so it never covers
    // the thing it marks — not Miso's face, not the lamp lens, not Mara.
    // Miso's marker tucks to the rect's left edge, clear of her head.
    const cx = h.id === 'cat' ? r.x + 22 : r.x + r.w / 2;
    const cy = r.y + 24;
    const hovered = input.hover && input.hover.kind === 'hotspot' && input.hover.id === h.id;
    const isShard = h.id.startsWith('shard-');
    const iconColor = isShard ? '#9fd8ff' : GOLD;
    ctx.save();
    // A small painted disc holding the object itself — the hotspot looks
    // like a thing you can use, not an empty ring.
    ctx.globalAlpha = hovered ? 0.98 : 0.9;
    ctx.fillStyle = 'rgba(10,14,28,0.72)';
    ctx.beginPath();
    ctx.arc(cx, cy, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = iconColor;
    ctx.lineWidth = hovered ? 3 : 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 21, 0, Math.PI * 2);
    ctx.stroke();
    glyph(ctx, h.icon, cx, cy, 26, iconColor);
    // The ring is only a subtle hover pulse now.
    if (hovered) {
      const pulse = 1 + 0.1 * Math.sin(t * 4);
      ctx.globalAlpha = 0.8;
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 28 * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    if (hovered) {
      ctx.save();
      ctx.font = 'bold 15px sans-serif';
      const w = ctx.measureText(h.label).width + 20;
      let lx = Math.min(Math.max(cx - w / 2, 8), VIEW_W - w - 8);
      const ly = Math.max(r.y - 34, 64);
      ctx.fillStyle = 'rgba(10,14,28,0.9)';
      roundRect(ctx, lx, ly, w, 26, 6);
      ctx.fill();
      ctx.fillStyle = GOLD;
      ctx.fillText(h.label, lx + 10, ly + 18);
      ctx.restore();
    }
  }
  // Navigation signs.
  for (const h of spots) {
    if (!h.nav) continue;
    const r = hotspotRect(h, state);
    ctx.save();
    ctx.fillStyle = 'rgba(10,14,28,0.75)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = TEAL;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = TEAL;
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(h.label, r.x + r.w / 2, r.y + r.h / 2 + 5);
    ctx.textAlign = 'left';
    ctx.restore();
  }
}

function drawPops(ctx, pops) {
  ctx.save();
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  for (const p of pops) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = GOLD;
    ctx.fillText(p.text, p.x, p.y - (1 - p.life) * 40);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawFireflies(ctx, state, t) {
  ctx.save();
  for (const f of state.fireflies) {
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * f.tw + f.ph));
    ctx.globalAlpha = tw * 0.8;
    circle(ctx, f.x, f.y, 2.5, '#ffe89a');
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

// ---- the Gearwind --------------------------------------------------------
// A brass dial: the gold mark spins, and the keeper clicks when it crosses
// the notch at the top. Three perfect winds and the mechanism turns again.
function drawWinding(ctx, state, t) {
  const w = state.winding;
  if (!w) return;
  const cx = 640;
  const cy = 300;
  ctx.save();
  ctx.fillStyle = 'rgba(8,10,24,0.78)';
  ctx.fillRect(0, 0, VIEW_W, SCENE_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('WIND THE GEARS', cx, 84);
  ctx.fillStyle = INK;
  ctx.font = '19px sans-serif';
  ctx.fillText('Click when the gold mark crosses the notch — three perfect winds', cx, 116);
  // Gear body.
  ctx.fillStyle = '#2c2f38';
  ctx.beginPath();
  ctx.arc(cx, cy, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 5;
  ctx.stroke();
  // Teeth.
  ctx.fillStyle = '#8a6d2f';
  for (let i = 0; i < 12; i += 1) {
    const a = (i * Math.PI) / 6;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.fillRect(-9, -168, 18, 26);
    ctx.restore();
  }
  // Inner ring + hub.
  ctx.strokeStyle = '#5a5142';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#3a3f4a';
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.stroke();
  // The notch at the top.
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(cx - 16, cy - 150);
  ctx.lineTo(cx + 16, cy - 150);
  ctx.lineTo(cx, cy - 122);
  ctx.closePath();
  ctx.fill();
  // The spinning gold mark.
  const rad = (w.angle * Math.PI) / 180;
  const mx = cx + 130 * Math.cos(rad);
  const my = cy + 130 * Math.sin(rad);
  ctx.fillStyle = '#ffe89a';
  ctx.beginPath();
  ctx.arc(mx, my, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Progress pips.
  for (let i = 0; i < w.needed; i += 1) {
    ctx.fillStyle = i < w.hits ? GOLD : '#3a4666';
    ctx.beginPath();
    ctx.arc(cx - 30 + i * 30, cy + 182, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = INK;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`Winds ${w.hits} / ${w.needed}`, cx, cy + 214);
  ctx.fillStyle = MUTED;
  ctx.font = '16px sans-serif';
  ctx.fillText('Esc to step away — the crank stays in your pack', cx, cy + 240);
  ctx.textAlign = 'left';
  ctx.restore();
}

// ---- screens -------------------------------------------------------------

function drawTitle(ctx, state, t) {
  // The title shows the lamp already burning — the promise of the game.
  paintLampRoom(ctx, { ...state, flags: { ...state.flags, lampLit: true } }, t);
  ctx.fillStyle = 'rgba(8,10,24,0.55)';
  ctx.fillRect(0, 0, VIEW_W, SCENE_H);
  // The lit lamp glows through the dimming, so the promise reads at a glance.
  const glow = ctx.createRadialGradient(640, 210, 20, 640, 210, 240);
  glow.addColorStop(0, 'rgba(255,230,150,0.5)');
  glow.addColorStop(1, 'rgba(255,230,150,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(400, 0, 480, 450);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('The Clockwork Lighthouse', VIEW_W / 2, 150);
  ctx.fillStyle = INK;
  ctx.font = '24px Georgia, serif';
  ctx.fillText('3 rooms, 8 puzzles, 12 shards, 12 logs, 3 chores, 2 endings, 2 modes — wind the gears, mind the cat', VIEW_W / 2, 195);
  ctx.font = '19px sans-serif';
  ctx.fillStyle = MUTED;
  const lines = [
    'The lamp is dark and a storm is coming. You are Mara, keeper of the light.',
    'Find the gear, the crank, the oil and a match — and relight the lamp before dawn.',
    "Miso's hints cost a star shard. After the lamp burns, signal the ships — two flashes mean safe passage.",
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 245 + i * 30));
  // Two ways to play: the calm night, or Storm Night — five minutes,
  // shuffled shards, a faster Gearwind, every point worth half again.
  const pulse = 1 + 0.03 * Math.sin(t * 3);
  ctx.save();
  ctx.translate(VIEW_W / 2, 380);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = GOLD;
  roundRect(ctx, -150, -30, 300, 60, 12);
  ctx.fill();
  ctx.fillStyle = '#1a1408';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Begin the night', 0, 9);
  ctx.restore();
  ctx.save();
  ctx.fillStyle = '#2c3e5e';
  roundRect(ctx, VIEW_W / 2 - 150, 424, 300, 60, 12);
  ctx.fill();
  ctx.strokeStyle = TEAL;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = TEAL;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Storm Night — 5 min, ×1.5', VIEW_W / 2, 461);
  ctx.restore();
  if (state.best > 0) {
    ctx.fillStyle = TEAL;
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(`Best score so far: ${state.best}`, VIEW_W / 2, 512);
  }
  ctx.fillStyle = MUTED;
  ctx.font = '15px sans-serif';
  ctx.fillText('Mouse + keyboard  ·  1–8 select pack items  ·  M mute  ·  P pause', VIEW_W / 2, 540);
  ctx.restore();
  drawDialogue(ctx, { ...state, dialogue: { speaker: 'Miso', text: 'Mrrp. (Translation: click Begin the night. The lamp will not light itself.)' } });
  drawInventory(ctx, state);
}

function drawEnd(ctx, state, won) {
  const b = scoreBreakdown(state);
  const ending = won ? ENDINGS[state.ending || 'early'] : null;
  ctx.save();
  ctx.fillStyle = won ? '#0e2237' : '#241a20';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Stars.
  for (const st of state.stars) circle(ctx, st.x, st.y % 300, st.r, 'rgba(243,234,216,0.6)');
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? GOLD : '#ff9a7a';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText(won ? (state.ending === 'late' ? 'Lit at the Last Minute' : 'The Lamp Burns Again') : 'Dawn Came Too Soon', VIEW_W / 2, 110);
  ctx.fillStyle = INK;
  ctx.font = '20px Georgia, serif';
  ctx.fillText(
    won
      ? (state.ending === 'late'
        ? 'Dawn was breaking as the beam caught — the Dawn Watch ending.'
        : 'The beam sweeps the storm, and somewhere out in the dark a ship turns for home.')
      : 'The sun rose on a dark lighthouse. The ships will have to wait for another night.',
    VIEW_W / 2,
    155,
  );
  // Score breakdown.
  const shardNet = state.shardsFound.size - state.shardsSpent;
  const rows = [
    ['Puzzles solved', `${state.solved.size} / 8`, `+${b.puzzles}`],
    ['Star shards', `${shardNet} / 12${state.shardsSpent > 0 ? ` (${state.shardsSpent} spent on hints)` : ''}`, `+${b.shards}`],
    ["Keeper's logs", `${state.logsFound.size} / 12`, `+${b.logs}`],
    ['Storm chores', `${state.choresDone.size} / 3`, `+${b.chores}`],
    ['Gearwind', state.windScore > 0 ? '3 perfect winds' : '—', `+${b.wind}`],
    ['Miso petted', state.flags.catPetted ? 'yes' : 'no', `+${b.cat}`],
    ['Signal to the ships', state.signal ? `${state.signal.flashes} flash${state.signal.flashes === 1 ? '' : 'es'}` : '—', state.signal ? (b.signal >= 0 ? `+${b.signal}` : `${b.signal}`) : '+0'],
    ['Time bonus', won ? `${Math.floor(state.timeLeft)}s left` : '—', `+${b.time}`],
  ];
  ctx.font = '19px sans-serif';
  let y = 196;
  for (const [label, value, pts] of rows) {
    ctx.fillStyle = MUTED;
    ctx.textAlign = 'left';
    ctx.fillText(label, 440, y);
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.fillText(value, 640, y);
    ctx.fillStyle = GOLD;
    ctx.textAlign = 'right';
    ctx.fillText(pts, 840, y);
    y += 28;
  }
  ctx.strokeStyle = '#3a4666';
  ctx.beginPath();
  ctx.moveTo(440, y - 6);
  ctx.lineTo(840, y - 6);
  ctx.stroke();
  if (state.mode === 'storm') {
    ctx.fillStyle = TEAL;
    ctx.font = '17px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Storm Night ×1.5', 440, y + 22);
    ctx.fillStyle = INK;
    ctx.textAlign = 'right';
    ctx.fillText(`subtotal ${b.subtotal}`, 840, y + 22);
    y += 26;
  }
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Total', 440, y + 28);
  ctx.textAlign = 'right';
  ctx.fillText(String(b.total), 840, y + 28);
  ctx.textAlign = 'center';
  ctx.fillStyle = TEAL;
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(`Rank: ${b.rank.name} — ${b.rank.blurb}`, VIEW_W / 2, y + 76);
  const reasons = won ? [] : failureReasons(state);
  if (won && ending) {
    ctx.fillStyle = INK;
    ctx.font = '18px Georgia, serif';
    ctx.fillText(`Ending: ${ending.name} — ${ending.line}`, VIEW_W / 2, y + 104);
  }
  if (!won) {
    ctx.fillStyle = '#ff9a7a';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText('Why the night failed:', VIEW_W / 2, y + 100);
    ctx.fillStyle = MUTED;
    ctx.font = '16px sans-serif';
    reasons.forEach((r, i) => ctx.fillText(`— ${r}`, VIEW_W / 2, y + 122 + i * 20));
  }
  const bestY = won ? y + 134 : y + 122 + reasons.length * 20 + 10;
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText(`Best this session: ${Math.max(state.best, b.total)}   ·   ${MODES[state.mode].name}   ·   Rooms visited: 3   ·   Moves: ${state.moves}`, VIEW_W / 2, bestY);
  // Again button.
  ctx.fillStyle = GOLD;
  roundRect(ctx, 490, 636, 300, 60, 12);
  ctx.fill();
  ctx.fillStyle = '#1a1408';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Light it again  (R)', VIEW_W / 2, 674);
  ctx.restore();
}

/** Main draw entry. `ui` carries pops, pause flag and hover input. */
export function render(ctx, state, input, ui, t) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (state.screen === SCREENS.TITLE) {
    drawTitle(ctx, state, t);
    return;
  }
  if (state.screen === SCREENS.WIN) {
    drawEnd(ctx, state, true);
    return;
  }
  if (state.screen === SCREENS.LOSE) {
    drawEnd(ctx, state, false);
    return;
  }
  if (state.room === 'lamp') paintLampRoom(ctx, state, t);
  else if (state.room === 'workshop') paintWorkshop(ctx, state, t);
  else paintShore(ctx, state, t);
  drawFireflies(ctx, state, t);
  drawHotspotMarkers(ctx, state, input, t);
  drawHud(ctx, state);
  drawDialogue(ctx, state);
  drawInventory(ctx, state, input);
  drawPops(ctx, ui.pops);
  if (state.winding) drawWinding(ctx, state, t);
  if (ui.paused) {
    ctx.save();
    ctx.fillStyle = 'rgba(8,10,24,0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = INK;
    ctx.font = 'bold 48px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Paused — the storm waits', VIEW_W / 2, VIEW_H / 2);
    ctx.font = '18px sans-serif';
    ctx.fillStyle = MUTED;
    ctx.fillText('Press P to carry on', VIEW_W / 2, VIEW_H / 2 + 40);
    ctx.restore();
  }
}
