// ship.js — the player's sloop, the Gilded Kancil. The helm answers at once:
// left/right turns the rudder, up/down trims the sails. Speed comes from the
// wind and the sail trim, and a heavy cargo hold drags the hull down.
import { CONFIG } from './config.js';
import { windFactor } from './wind.js';
import { angleDifference, clamp } from './random.js';

export function makePlayerShip() {
  return {
    x: 480,
    y: 1420,
    heading: -Math.PI / 2,
    speed: 0,
    sail: 0.7,
    hull: CONFIG.playerHullMax,
    turnInput: 0,
    sailInput: 0,
    wake: [],
    wakeTimer: 0,
  };
}

export function steerShip(ship, input, wind, economy, dt) {
  const cargoLoad = economy.cargo / CONFIG.cargoMax;
  const loadPenalty = 1 - cargoLoad * CONFIG.cargoSlowdown * 0.5;
  ship.heading += input.turn * CONFIG.shipTurnRate * dt;
  ship.sail = clamp(ship.sail + input.sailTrim * dt * CONFIG.sailTrimRate, 0.15, 1);
  const windPush = windFactor(wind, ship.heading);
  const targetSpeed = CONFIG.shipMaxSpeed * ship.sail * windPush * loadPenalty;
  const accel = targetSpeed > ship.speed ? 90 : 160;
  if (ship.speed < targetSpeed) ship.speed = Math.min(targetSpeed, ship.speed + accel * dt);
  else ship.speed = Math.max(targetSpeed, ship.speed - accel * dt);
  ship.x += Math.cos(ship.heading) * ship.speed * dt;
  ship.y += Math.sin(ship.heading) * ship.speed * dt;
  ship.x = clamp(ship.x, 60, CONFIG.worldWidth - 60);
  ship.y = clamp(ship.y, 60, CONFIG.worldHeight - 60);
  ship.wakeTimer += dt;
  if (ship.wakeTimer > 0.09 && ship.speed > 30) {
    ship.wakeTimer = 0;
    ship.wake.push({ x: ship.x - Math.cos(ship.heading) * 26, y: ship.y - Math.sin(ship.heading) * 26, age: 0 });
    if (ship.wake.length > 26) ship.wake.shift();
  }
  for (const drop of ship.wake) drop.age += dt;
  ship.wake = ship.wake.filter((drop) => drop.age < 1.4);
}

export function shipNose(ship) {
  return { x: ship.x + Math.cos(ship.heading) * 30, y: ship.y + Math.sin(ship.heading) * 30 };
}

export function shipBroadsideMuzzle(ship, side) {
  const sideAngle = ship.heading + side * (Math.PI / 2);
  return {
    x: ship.x + Math.cos(sideAngle) * 22,
    y: ship.y + Math.sin(sideAngle) * 22,
    angle: sideAngle,
  };
}

export function headingTowards(ship, tx, ty) {
  return angleDifference(ship.heading, Math.atan2(ty - ship.y, tx - ship.x));
}
