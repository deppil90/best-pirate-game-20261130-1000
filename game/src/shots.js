// shots.js — deterministic screenshot scenes. A URL such as
// ?shot=battle&seed=1 puts the game into a fixed pose: fixed seed, fixed
// ship and enemy positions, a fixed number of ticks, then the frame freezes.
// The same query always renders the same picture.
import { CONFIG } from './config.js';
import { makeEnemy } from './enemy.js';

export const SHOT_SCENES = {
  title: { label: 'Title screen over the charted sea' },
  sail: { label: 'Ship under sail with the crew and cargo panel' },
  battle: { label: 'Broadside battle, cannon arc on the water' },
  treasure: { label: 'Treasure and cargo on the horizon' },
};

export function parseShotQuery(search) {
  const params = new URLSearchParams(search || '');
  const shot = params.get('shot');
  if (!shot || !SHOT_SCENES[shot]) return null;
  const seed = Number(params.get('seed') || 1) || 1;
  return { shot, seed };
}

// Pose the state for one named shot, then let the fixed tick count run.
export function applyShotScene(state, shotName, seed) {
  state.mode = 'shot';
  state.shotName = shotName;
  const ship = state.ship;
  if (shotName === 'title') {
    state.mode = 'title';
    ship.x = 1500;
    ship.y = 1100;
    ship.heading = -0.5;
    ship.sail = 0.85;
    // A rival sail on the horizon, even behind the title card.
    state.enemies = [makeEnemy(4, 2050, 800, seed)];
    state.enemies[0].heading = 2.5;
    return;
  }
  if (shotName === 'sail') {
    ship.x = 1500;
    ship.y = 1100;
    ship.heading = -0.45;
    ship.sail = 0.9;
    ship.speed = 170;
    state.enemies = [makeEnemy(0, 1950, 1000, seed), makeEnemy(1, 1000, 1250, seed)];
    state.enemies[0].heading = 2.4;
    state.enemies[1].heading = 1.1;
    state.economy.cargo = 18;
    state.economy.crew = 16;
    state.economy.doubloons = 240;
    state.economy.shipsSunk = 2;
    state.economy.lastEvent = 'Treasure hauled aboard: +25 doubloons. The crew cheers, Captain.';
    state.aimSide = 1;
    return;
  }
  if (shotName === 'battle') {
    ship.x = 1500;
    ship.y = 1150;
    ship.heading = -0.35;
    ship.sail = 0.85;
    ship.speed = 150;
    state.enemies = [makeEnemy(0, 1830, 980, seed), makeEnemy(2, 1750, 1420, seed)];
    state.enemies[0].heading = 2.6;
    state.enemies[1].heading = -2.2;
    state.economy.cargo = 12;
    state.economy.doubloons = 310;
    state.economy.shipsSunk = 3;
    state.economy.lastEvent = 'Broadside away! The Rusted Eel takes a full hit amidships.';
    state.aimSide = 1;
    // Balls posed along the starboard arc (heading -0.35, broadside angle
    // 1.22 rad, direction about (0.34, 0.94)): they must fly inside the fan.
    state.cannon.balls = [
      { x: 1548, y: 1284, vx: 190, vy: 590, travelled: 120, maxRange: CONFIG.cannonRange, fromPlayer: true, damage: 26, age: 0.1 },
      { x: 1565, y: 1331, vx: 211, vy: 583, travelled: 170, maxRange: CONFIG.cannonRange, fromPlayer: true, damage: 26, age: 0.05 },
      { x: 1582, y: 1378, vx: 232, vy: 575, travelled: 220, maxRange: CONFIG.cannonRange, fromPlayer: true, damage: 26, age: 0.15 },
    ];
    state.splashes = [{ x: 1680, y: 1330, age: 0.2 }];
    return;
  }
  // treasure
  ship.x = 1250;
  ship.y = 900;
  ship.heading = 0.5;
  ship.sail = 0.7;
  ship.speed = 110;
  state.enemies = [makeEnemy(3, 1750, 700, seed)];
  state.enemies[0].heading = 2.9;
  state.economy.cargo = 26;
  state.economy.doubloons = 180;
  state.economy.lastEvent = 'A glint on the waves — floating cargo, dead ahead. Haul it in!';
  state.aimSide = -1;
  const near = state.sea.treasures[0];
  if (near) {
    near.x = ship.x + 260;
    near.y = ship.y + 90;
    near.kind = 'treasure';
    near.taken = false;
  }
  const nearCargo = state.sea.treasures[1];
  if (nearCargo) {
    nearCargo.x = ship.x + 330;
    nearCargo.y = ship.y - 60;
    nearCargo.kind = 'cargo';
    nearCargo.taken = false;
  }
}
