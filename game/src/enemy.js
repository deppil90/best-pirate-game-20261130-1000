// enemy.js — rival pirate ships on the horizon. Each one picks a stance:
// chase the player, circle at cannon range, or flee when its hull is low.
// They fire broadsides of their own, and sinking one pays doubloons.
import { CONFIG, NAMES } from './config.js';
import { angleDifference, clamp, distance, makeRng } from './random.js';

export function makeEnemy(id, x, y, seed) {
  const rng = makeRng(seed + id * 7919);
  const captain = NAMES.enemyCaptains[id % NAMES.enemyCaptains.length];
  const shipName = NAMES.enemyShips[id % NAMES.enemyShips.length];
  return {
    id,
    x,
    y,
    heading: rng.range(0, Math.PI * 2),
    speed: 0,
    hull: CONFIG.enemyHull,
    maxHull: CONFIG.enemyHull,
    captain,
    shipName,
    stance: 'chase',
    fireTimer: rng.range(1.2, 2.4),
    wake: [],
    wakeTimer: 0,
    sunk: false,
    sinkTimer: 0,
    color: id % 2 === 0 ? '#3a2a3a' : '#233026',
    sailColor: id % 2 === 0 ? '#8e2f26' : '#2e4a3a',
  };
}

export function spawnEnemies(count, player, seed) {
  const rng = makeRng(seed + 4242);
  const list = [];
  for (let i = 0; i < count; i++) {
    const angle = rng.range(0, Math.PI * 2);
    const dist = rng.range(520, 900);
    const x = clamp(player.x + Math.cos(angle) * dist, 120, CONFIG.worldWidth - 120);
    const y = clamp(player.y + Math.sin(angle) * dist, 120, CONFIG.worldHeight - 120);
    list.push(makeEnemy(i, x, y, seed));
  }
  return list;
}

export function updateEnemy(enemy, player, dt, fireCallback) {
  if (enemy.sunk) {
    enemy.sinkTimer += dt;
    return;
  }
  const dist = distance(enemy.x, enemy.y, player.x, player.y);
  const toPlayer = Math.atan2(player.y - enemy.y, player.x - enemy.x);
  if (enemy.hull < enemy.maxHull * 0.3) enemy.stance = 'flee';
  else if (dist < CONFIG.enemyFireRange * 0.9) enemy.stance = 'circle';
  else enemy.stance = 'chase';
  let desired = toPlayer;
  if (enemy.stance === 'circle') desired = toPlayer + Math.PI / 2;
  if (enemy.stance === 'flee') desired = toPlayer + Math.PI;
  const turn = clamp(angleDifference(enemy.heading, desired), -1, 1);
  enemy.heading += turn * 1.4 * dt;
  const targetSpeed = enemy.stance === 'circle' ? CONFIG.enemySpeed * 0.8 : CONFIG.enemySpeed;
  enemy.speed += (targetSpeed - enemy.speed) * Math.min(1, dt * 1.2);
  enemy.x += Math.cos(enemy.heading) * enemy.speed * dt;
  enemy.y += Math.sin(enemy.heading) * enemy.speed * dt;
  enemy.x = clamp(enemy.x, 60, CONFIG.worldWidth - 60);
  enemy.y = clamp(enemy.y, 60, CONFIG.worldHeight - 60);
  enemy.wakeTimer += dt;
  if (enemy.wakeTimer > 0.12 && enemy.speed > 20) {
    enemy.wakeTimer = 0;
    enemy.wake.push({ x: enemy.x - Math.cos(enemy.heading) * 24, y: enemy.y - Math.sin(enemy.heading) * 24, age: 0 });
    if (enemy.wake.length > 20) enemy.wake.shift();
  }
  for (const drop of enemy.wake) drop.age += dt;
  enemy.wake = enemy.wake.filter((drop) => drop.age < 1.2);
  enemy.fireTimer -= dt;
  if (enemy.fireTimer <= 0 && dist < CONFIG.enemyFireRange && enemy.stance !== 'flee') {
    enemy.fireTimer = CONFIG.enemyFireCooldown + (enemy.id % 3) * 0.35;
    const side = Math.sin(toPlayer - enemy.heading) >= 0 ? 1 : -1;
    fireCallback(enemy, side);
  }
}

export function damageEnemy(enemy, amount) {
  enemy.hull = Math.max(0, enemy.hull - amount);
  if (enemy.hull <= 0 && !enemy.sunk) {
    enemy.sunk = true;
    enemy.sinkTimer = 0;
    return true;
  }
  return false;
}
