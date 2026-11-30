// crew.js — the crew and cargo ledger: doubloons, crew, cargo and the
// trade-offs between them. More crew reloads the guns faster but eats an
// upkeep wage; more cargo earns more at port but drags the ship slower.
import { CONFIG } from './config.js';
import { clamp } from './random.js';

export function makeEconomy() {
  return {
    doubloons: CONFIG.doubloonStart,
    crew: CONFIG.crewStart,
    cargo: 0,
    shipsSunk: 0,
    treasureFound: 0,
    upkeepTimer: 0,
    lastEvent: 'Set sail from Port Lantera. The chart is yours, Captain.',
  };
}

export function addDoubloons(economy, amount, note) {
  economy.doubloons += amount;
  if (note) economy.lastEvent = note;
}

export function addCargo(economy, amount) {
  const space = CONFIG.cargoMax - economy.cargo;
  const taken = Math.min(space, amount);
  economy.cargo += taken;
  return taken;
}

export function sellCargo(economy) {
  if (economy.cargo <= 0) return 0;
  const earned = economy.cargo * CONFIG.cargoSellPrice;
  economy.doubloons += earned;
  economy.lastEvent = `Sold ${economy.cargo} cargo at Port Lantera for ${earned} doubloons.`;
  economy.cargo = 0;
  return earned;
}

export function hireCrew(economy, count) {
  const cost = count * CONFIG.crewHireCost;
  if (economy.crew + count > CONFIG.crewMax) return false;
  if (economy.doubloons < cost) return false;
  economy.doubloons -= cost;
  economy.crew += count;
  economy.lastEvent = `Hired ${count} crew at Port Lantera for ${cost} doubloons.`;
  return true;
}

export function payUpkeep(economy, dt) {
  economy.upkeepTimer += dt;
  if (economy.upkeepTimer < 60) return;
  economy.upkeepTimer -= 60;
  const wage = Math.ceil((economy.crew * CONFIG.upkeepPerMinute) / 10);
  if (wage <= 0) return;
  economy.doubloons = Math.max(0, economy.doubloons - wage);
  economy.lastEvent = `Crew wages paid: ${wage} doubloons.`;
}

export function cargoValue(economy) {
  return economy.cargo * CONFIG.cargoSellPrice;
}

export function reloadSeconds(economy) {
  return Math.max(0.55, CONFIG.cannonReloadBase - economy.crew * CONFIG.cannonReloadPerCrew);
}

export function cargoLoadFraction(economy) {
  return clamp(economy.cargo / CONFIG.cargoMax, 0, 1);
}

export function score(economy) {
  return economy.doubloons + economy.shipsSunk * 100;
}
