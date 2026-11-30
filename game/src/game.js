// game.js — the loop and the rules: states (title, playing, paused, over,
// won), collisions, pickups, trading at port, enemy waves and the score.
// One tick moves the world by dt seconds; the renderer draws what it made.
import { CONFIG, NAMES } from './config.js';
import { makeRng, distance, clamp } from './random.js';
import { makeWind, updateWind } from './wind.js';
import { makeSea, updateSea, islandAt, nearPort, pickupAt } from './sea.js';
import { makePlayerShip, steerShip, shipBroadsideMuzzle } from './ship.js';
import { spawnEnemies, updateEnemy, damageEnemy } from './enemy.js';
import { makeCannonState, fireBroadside, fireEnemyBall, updateBalls, ballHitsShip } from './cannon.js';
import { makeEconomy, addDoubloons, addCargo, sellCargo, hireCrew, payUpkeep } from './crew.js';
import { makeAudio, ensureAudio, soundCannon, soundSplash, soundCoin, soundHit, soundClick, soundVictory, toggleMute } from './audio.js';
import { makeInput, attachInput, pollInput, consumePress, consumeClick, clearPresses } from './input.js';
import { makeRenderer, render } from './render.js';
import { parseShotQuery, applyShotScene } from './shots.js';

export function createGame(canvas) {
  const state = {
    canvas,
    mode: 'title',
    time: 0,
    seed: CONFIG.worldSeed,
    ship: makePlayerShip(),
    wind: makeWind(CONFIG.worldSeed),
    sea: makeSea(CONFIG.worldSeed),
    enemies: [],
    cannon: makeCannonState(),
    economy: makeEconomy(),
    audio: makeAudio(),
    input: makeInput(),
    renderer: makeRenderer(canvas),
    splashes: [],
    aimSide: 1,
    shotName: null,
    shotTicks: 0,
    spawnTimer: 9,
    rng: makeRng(CONFIG.worldSeed + 77),
  };
  state.enemies = spawnEnemies(3, state.ship, CONFIG.worldSeed);
  attachInput(state.input, canvas);
  const shot = parseShotQuery(window.location.search);
  if (shot) {
    applyShotScene(state, shot.shot, shot.seed);
    state.shotTicks = 0;
  }
  return state;
}

function resetGame(state) {
  state.ship = makePlayerShip();
  state.wind = makeWind(CONFIG.worldSeed);
  state.sea = makeSea(CONFIG.worldSeed);
  state.enemies = spawnEnemies(3, state.ship, CONFIG.worldSeed);
  state.cannon = makeCannonState();
  state.economy = makeEconomy();
  state.splashes = [];
  state.aimSide = 1;
  state.spawnTimer = 9;
  state.mode = 'playing';
  state.time = 0;
}

function startGame(state) {
  ensureAudio(state.audio);
  soundClick(state.audio);
  resetGame(state);
}

function firePlayerBroadside(state, side) {
  const muzzle = shipBroadsideMuzzle(state.ship, side);
  const fired = fireBroadside(state.cannon, muzzle, side, state.economy.crew);
  if (fired) {
    soundCannon(state.audio);
    state.aimSide = side;
  }
  return fired;
}

function enemyFire(state, enemy, side) {
  const muzzle = shipBroadsideMuzzle(enemy, side);
  const angle = muzzle.angle + (state.rng.next() - 0.5) * 0.3;
  fireEnemyBall(state.cannon, muzzle, angle);
  soundCannon(state.audio);
}

function handleHits(state) {
  const balls = state.cannon.balls;
  const kept = [];
  for (const ball of balls) {
    let consumed = false;
    if (ball.fromPlayer) {
      for (const enemy of state.enemies) {
        if (!enemy.sunk && ballHitsShip(ball, enemy.x, enemy.y, 34)) {
          const sunk = damageEnemy(enemy, ball.damage);
          soundHit(state.audio);
          if (sunk) {
            state.economy.shipsSunk += 1;
            addDoubloons(state.economy, CONFIG.sinkReward, `Sank ${enemy.shipName}! +${CONFIG.sinkReward} doubloons.`);
            soundCoin(state.audio);
          } else {
            state.economy.lastEvent = `Hit on ${enemy.shipName} — hull ${Math.max(0, Math.ceil(enemy.hull))}.`;
          }
          consumed = true;
          break;
        }
      }
    } else if (ballHitsShip(ball, state.ship.x, state.ship.y, 36)) {
      state.ship.hull -= ball.damage;
      soundHit(state.audio);
      state.economy.lastEvent = 'Incoming fire! Hull takes a hit.';
      consumed = true;
    }
    if (!consumed) kept.push(ball);
  }
  state.cannon.balls = kept;
}

function handlePickups(state) {
  const item = pickupAt(state.sea, state.ship.x, state.ship.y);
  if (!item) return;
  item.taken = true;
  if (item.kind === 'treasure') {
    addDoubloons(state.economy, CONFIG.treasureValue, `Treasure chest hauled aboard: +${CONFIG.treasureValue} doubloons!`);
    state.economy.treasureFound += 1;
  } else {
    const taken = addCargo(state.economy, 6);
    state.economy.lastEvent = taken > 0
      ? `Floating cargo hauled aboard: +${taken} cargo. Sell it at Port Lantera.`
      : 'Cargo hold is full — sell at Port Lantera first.';
  }
  soundCoin(state.audio);
}

function handlePort(state) {
  if (!nearPort(state.sea, state.ship.x, state.ship.y)) return;
  if (consumePress(state.input, '1')) {
    const earned = sellCargo(state.economy);
    if (earned > 0) soundCoin(state.audio);
    else state.economy.lastEvent = 'Hold is empty — nothing to sell. Bring cargo from the sea.';
  }
  if (consumePress(state.input, '2')) {
    const hired = hireCrew(state.economy, 2);
    if (hired) soundCoin(state.audio);
    else state.economy.lastEvent = 'Cannot hire: hold full of crew or not enough doubloons.';
  }
}

function handleIslands(state) {
  const isle = islandAt(state.sea, state.ship.x, state.ship.y, 26);
  if (isle) {
    state.ship.x -= Math.cos(state.ship.heading) * state.ship.speed * 0.016;
    state.ship.y -= Math.sin(state.ship.heading) * state.ship.speed * 0.016;
    state.ship.speed *= 0.86;
    state.ship.hull = Math.max(0, state.ship.hull - 0.12);
    if (state.ship.hull <= 0) return;
    state.economy.lastEvent = `Scraped ${isle.name} — hull takes damage. Steer clear!`;
  }
}

function updatePlaying(state, dt) {
  const input = state.input;
  pollInput(input);
  updateWind(state.wind, dt, state.time);
  updateSea(state.sea, dt);
  steerShip(state.ship, input, state.wind, state.economy, dt);
  payUpkeep(state.economy, dt);
  for (const enemy of state.enemies) {
    updateEnemy(enemy, state.ship, dt, (foe, side) => enemyFire(state, foe, side));
  }
  state.enemies = state.enemies.filter((e) => !e.sunk || e.sinkTimer < 1.4);
  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0 && state.enemies.length < 5) {
    state.spawnTimer = 16;
    const fresh = spawnEnemies(1, state.ship, CONFIG.worldSeed + Math.floor(state.time));
    state.enemies.push(fresh[0]);
    state.economy.lastEvent = `A sail on the horizon — ${fresh[0].shipName} approaches!`;
  }
  updateBalls(state.cannon, dt, (x, y) => {
    state.splashes.push({ x, y, age: 0 });
    soundSplash(state.audio);
  });
  for (const s of state.splashes) s.age += dt;
  state.splashes = state.splashes.filter((s) => s.age < 0.6);
  handleHits(state);
  handlePickups(state);
  handlePort(state);
  handleIslands(state);
  if (input.keys.has(' ') || consumePress(input, ' ')) {
    firePlayerBroadside(state, state.aimSide);
  }
  const click = consumeClick(input);
  if (click) {
    ensureAudio(state.audio);
    const dx = click.x + state.renderer.cameraX - state.ship.x;
    const dy = click.y + state.renderer.cameraY - state.ship.y;
    const side = Math.sin(Math.atan2(dy, dx) - state.ship.heading) >= 0 ? 1 : -1;
    firePlayerBroadside(state, side);
  }
  if (state.ship.hull <= 0) {
    state.mode = 'over';
    return;
  }
  if (state.economy.doubloons >= CONFIG.winDoubloons) {
    state.mode = 'won';
    soundVictory(state.audio);
  }
}

function updateShot(state, dt) {
  updateWind(state.wind, dt, state.time);
  updateSea(state.sea, dt);
  // Cannonballs stay posed where the scene put them: the battle shot must
  // show them mid-flight, so the shot mode never advances or splashes them.
  for (const s of state.splashes) s.age += dt;
  state.splashes = state.splashes.filter((s) => s.age < 0.6);
  for (const enemy of state.enemies) {
    enemy.x += Math.cos(enemy.heading) * 14 * dt;
    enemy.y += Math.sin(enemy.heading) * 14 * dt;
  }
  state.shotTicks += 1;
  if (state.shotTicks >= CONFIG.shotTickCount) {
    state.shotFrozen = true;
  }
}

export function tick(state, dt) {
  state.time += dt;
  const input = state.input;
  if (consumePress(input, 'm')) toggleMute(state.audio);
  if (state.mode === 'title') {
    updateWind(state.wind, dt, state.time);
    updateSea(state.sea, dt);
    if (consumePress(input, 'enter') || consumeClick(input)) startGame(state);
    return;
  }
  if (state.mode === 'playing') {
    if (consumePress(input, 'p')) {
      state.mode = 'paused';
      clearPresses(input);
      return;
    }
    updatePlaying(state, dt);
    return;
  }
  if (state.mode === 'paused') {
    if (consumePress(input, 'p')) state.mode = 'playing';
    return;
  }
  if (state.mode === 'shot') {
    if (!state.shotFrozen) updateShot(state, dt);
    return;
  }
  if (state.mode === 'over' || state.mode === 'won') {
    if (consumePress(input, 'r')) startGame(state);
  }
}

export function startLoop(state) {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    tick(state, dt);
    render(state.renderer, state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
