// wind.js — the wind that decides how fast any ship can sail. It drifts on
// its own clock: direction veers slowly, strength gusts and fades. Sailing
// with the wind behind you is fast; sailing straight into it is slow, and
// trimming the sails (sail level 0..1) is the lever the player controls.
import { clamp, lerp } from './random.js';

export function makeWind(seed) {
  const wind = {
    direction: -0.6,
    strength: 0.55,
    targetDirection: -0.6,
    targetStrength: 0.55,
    timer: 0,
    changeEvery: 14,
    seed,
  };
  return wind;
}

// Advance the wind by dt seconds. A tiny deterministic wobble comes from the
// seed so screenshot scenes always show the same breeze.
export function updateWind(wind, dt, time) {
  wind.timer += dt;
  if (wind.timer >= wind.changeEvery) {
    wind.timer = 0;
    const wobble = Math.sin(time * 0.021 + wind.seed * 0.0013) * 0.9;
    wind.targetDirection += wobble * 0.45;
    wind.targetStrength = clamp(wind.targetStrength + (Math.sin(time * 0.013 + 2.1) * 0.3), 0.15, 1);
  }
  wind.direction = lerp(wind.direction, wind.targetDirection, dt * 0.08);
  wind.strength = lerp(wind.strength, wind.targetStrength, dt * 0.08);
}

// How well a heading catches the wind: 1 with the wind behind the sails,
// 0.25 straight into it, and a smooth curve between the two.
export function windFactor(wind, heading) {
  const withWind = (Math.cos(heading - wind.direction) + 1) / 2;
  return 0.25 + 0.75 * withWind;
}

export function windLabel(wind) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const deg = ((wind.direction * 180) / Math.PI + 360) % 360;
  const idx = Math.round(deg / 45) % 8;
  const strengthWord = wind.strength < 0.35 ? 'light breeze' : wind.strength < 0.7 ? 'steady wind' : 'strong gale';
  return `${dirs[idx]} · ${strengthWord} (${Math.round(wind.strength * 100)}%)`;
}

export function windArrowAngle(wind) {
  return wind.direction;
}
