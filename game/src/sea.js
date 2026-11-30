// sea.js — the charted sea: islands with names, the home port, drifting
// waves, and floating treasure and cargo to pick up. The world is built once
// from a seed, so the same chart appears in every session and screenshot.
import { CONFIG, NAMES } from './config.js';
import { makeRng, distance } from './random.js';

export function makeSea(seed) {
  const rng = makeRng(seed);
  const islands = [];
  const spots = [
    { x: 620, y: 520 },
    { x: 1650, y: 420 },
    { x: 2650, y: 620 },
    { x: 900, y: 1650 },
    { x: 2050, y: 1750 },
    { x: 3050, y: 1850 },
  ];
  for (let i = 0; i < spots.length; i++) {
    const spot = spots[i];
    const info = NAMES.islands[i % NAMES.islands.length];
    islands.push({
      x: spot.x + rng.range(-70, 70),
      y: spot.y + rng.range(-60, 60),
      radius: rng.range(95, 150),
      name: info.name,
      label: info.label,
      palms: Math.floor(rng.range(4, 9)),
      palmSeed: Math.floor(rng.range(1, 100000)),
    });
  }
  const port = { x: 420, y: 2080, radius: 130, name: NAMES.homePort };
  const treasures = [];
  for (let i = 0; i < 10; i++) {
    treasures.push({
      x: rng.range(300, CONFIG.worldWidth - 300),
      y: rng.range(300, CONFIG.worldHeight - 300),
      kind: rng.chance(0.55) ? 'treasure' : 'cargo',
      bob: rng.range(0, Math.PI * 2),
      taken: false,
    });
  }
  // Keep pickups clear of islands and the port.
  for (const t of treasures) {
    for (const isle of islands) {
      if (distance(t.x, t.y, isle.x, isle.y) < isle.radius + 70) {
        t.x = (t.x + 700) % (CONFIG.worldWidth - 400) + 200;
        t.y = (t.y + 500) % (CONFIG.worldHeight - 400) + 200;
      }
    }
    if (distance(t.x, t.y, port.x, port.y) < port.radius + 90) {
      t.x += 420;
      t.y -= 260;
    }
  }
  return { islands, port, treasures, seed, wavePhase: 0 };
}

export function updateSea(sea, dt) {
  sea.wavePhase += dt;
  // Treasure and cargo drift gently with the swell so the sea feels alive.
  for (const item of sea.treasures) {
    if (item.taken) continue;
    item.x += Math.sin(sea.wavePhase * 0.4 + item.bob) * 1.2 * dt;
    item.y += Math.cos(sea.wavePhase * 0.33 + item.bob) * 0.9 * dt;
  }
}

export function islandAt(sea, x, y, margin) {
  for (const isle of sea.islands) {
    if (distance(x, y, isle.x, isle.y) < isle.radius + (margin || 0)) return isle;
  }
  return null;
}

export function nearPort(sea, x, y) {
  return distance(x, y, sea.port.x, sea.port.y) < sea.port.radius + 60;
}

export function pickupAt(sea, x, y) {
  for (const t of sea.treasures) {
    if (!t.taken && distance(x, y, t.x, t.y) < 46) return t;
  }
  return null;
}
