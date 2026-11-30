// cannon.js — broadsides, cannonballs and the aim arc drawn on the water.
// A broadside fires from one side of the ship in a fan; the arc preview
// shows exactly where the balls will fly, so aiming is honest, not luck.
import { CONFIG } from './config.js';
import { distance } from './random.js';

export function makeCannonState() {
  return { balls: [], reload: 0, lastSide: 1, firedCount: 0 };
}

export function cannonReady(state) {
  return state.reload <= 0;
}

export function fireBroadside(state, muzzle, side, crewCount) {
  if (state.reload > 0) return false;
  const reloadTime = Math.max(
    0.55,
    CONFIG.cannonReloadBase - crewCount * CONFIG.cannonReloadPerCrew,
  );
  state.reload = reloadTime;
  state.lastSide = side;
  const spread = [-0.16, 0, 0.16];
  for (const offset of spread) {
    const angle = muzzle.angle + offset;
    state.balls.push({
      x: muzzle.x,
      y: muzzle.y,
      vx: Math.cos(angle) * CONFIG.cannonSpeed,
      vy: Math.sin(angle) * CONFIG.cannonSpeed,
      travelled: 0,
      maxRange: CONFIG.cannonRange,
      fromPlayer: true,
      damage: CONFIG.cannonDamage,
      age: 0,
    });
  }
  state.firedCount += 3;
  return true;
}

export function fireEnemyBall(state, muzzle, angle) {
  state.balls.push({
    x: muzzle.x,
    y: muzzle.y,
    vx: Math.cos(angle) * (CONFIG.cannonSpeed * 0.85),
    vy: Math.sin(angle) * (CONFIG.cannonSpeed * 0.85),
    travelled: 0,
    maxRange: CONFIG.enemyFireRange,
    fromPlayer: false,
    damage: 9,
    age: 0,
  });
}

export function updateBalls(state, dt, onSplash) {
  for (const ball of state.balls) {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    const step = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy) * dt;
    ball.travelled += step;
    ball.age += dt;
  }
  const kept = [];
  for (const ball of state.balls) {
    if (ball.travelled >= ball.maxRange || ball.age > 3) {
      if (onSplash) onSplash(ball.x, ball.y);
      continue;
    }
    kept.push(ball);
  }
  state.balls = kept;
  if (state.reload > 0) state.reload -= dt;
}

// The arc the HUD draws: centre angle, half-width and range of the fan.
export function aimArc(ship, side) {
  const centre = ship.heading + side * (Math.PI / 2);
  return { centre, half: CONFIG.cannonArcHalf, range: CONFIG.cannonRange };
}

// Fraction of the reload that has finished: 1 means the guns are ready.
export function reloadFraction(state, crewCount) {
  const total = Math.max(0.55, CONFIG.cannonReloadBase - crewCount * CONFIG.cannonReloadPerCrew);
  return state.reload <= 0 ? 1 : 1 - state.reload / total;
}

export function ballHitsShip(ball, shipX, shipY, radius) {
  return distance(ball.x, ball.y, shipX, shipY) < radius;
}
