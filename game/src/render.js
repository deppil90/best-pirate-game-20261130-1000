// render.js — everything the player sees, drawn on one canvas: the charted
// sea, the islands, the ships, the cannon arc on the water, and the crew and
// cargo panel. Screenshots are judged from these frames, so the palette is
// strong and the HUD stays readable at small size.
import { CONFIG, NAMES, PALETTE } from './config.js';
import { aimArc, reloadFraction } from './cannon.js';
import { windLabel } from './wind.js';
import { score } from './crew.js';
import { clamp } from './random.js';

export function makeRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return { canvas, ctx, cameraX: 0, cameraY: 0 };
}

function drawSeaBackground(renderer, state) {
  const { ctx, canvas } = renderer;
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, PALETTE.seaMid);
  grad.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function drawChartGrid(renderer, state) {
  const { ctx } = renderer;
  const step = 180;
  const startX = -((renderer.cameraX % step) + step) % step;
  const startY = -((renderer.cameraY % step) + step) % step;
  ctx.strokeStyle = 'rgba(191, 232, 239, 0.10)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = startX; x <= renderer.canvas.width; x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, renderer.canvas.height);
  }
  for (let y = startY; y <= renderer.canvas.height; y += step) {
    ctx.moveTo(0, y);
    ctx.lineTo(renderer.canvas.width, y);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(191, 232, 239, 0.35)';
  ctx.font = '11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('CHART OF THE LANTERN SEA · 1:240 000', 14, renderer.canvas.height - 12);
}

function drawWaves(renderer, state) {
  const { ctx } = renderer;
  ctx.strokeStyle = 'rgba(191, 232, 239, 0.28)';
  ctx.lineWidth = 2;
  const t = state.time;
  for (let i = 0; i < 46; i++) {
    const wx = ((i * 317 + 180) % CONFIG.worldWidth) - renderer.cameraX;
    const wy = ((i * 211 + 90) % CONFIG.worldHeight) - renderer.cameraY;
    if (wx < -60 || wx > renderer.canvas.width + 60 || wy < -30 || wy > renderer.canvas.height + 30) continue;
    const phase = Math.sin(t * 1.3 + i * 1.7) * 3;
    ctx.beginPath();
    ctx.arc(wx, wy + phase, 14 + (i % 3) * 5, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
}

function drawIsland(renderer, isle, state) {
  const { ctx } = renderer;
  const x = isle.x - renderer.cameraX;
  const y = isle.y - renderer.cameraY;
  const r = isle.radius;
  ctx.fillStyle = PALETTE.sand;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f8f5f';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.rock;
  ctx.beginPath();
  ctx.arc(x - r * 0.25, y - r * 0.2, r * 0.22, 0, Math.PI * 2);
  ctx.arc(x + r * 0.3, y + r * 0.25, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < isle.palms; i++) {
    const a = (i / isle.palms) * Math.PI * 2 + isle.palmSeed * 0.001;
    const px = x + Math.cos(a) * r * 0.45;
    const py = y + Math.sin(a) * r * 0.45;
    ctx.strokeStyle = '#5d3a1a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + 3, py - 14);
    ctx.stroke();
    ctx.fillStyle = PALETTE.palm;
    ctx.beginPath();
    ctx.arc(px + 3, py - 16, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#0b2233';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(isle.label.toUpperCase(), x, y + r + 20);
}

function drawPort(renderer, port) {
  const { ctx } = renderer;
  const x = port.x - renderer.cameraX;
  const y = port.y - renderer.cameraY;
  ctx.fillStyle = PALETTE.sand;
  ctx.beginPath();
  ctx.arc(x, y, port.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9a86a';
  ctx.fillRect(x - 46, y - 30, 92, 60);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(x - 46, y - 38, 92, 10);
  ctx.fillStyle = PALETTE.danger;
  ctx.beginPath();
  ctx.moveTo(x, y - 62);
  ctx.lineTo(x + 26, y - 50);
  ctx.lineTo(x, y - 40);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0b2233';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(port.name.toUpperCase(), x, y + port.radius + 20);
  ctx.font = '12px Georgia, serif';
  ctx.fillText('DOCK HERE TO TRADE · 1 = SELL CARGO · 2 = HIRE CREW', x, y + port.radius + 38);
}

function drawTreasure(renderer, item, state) {
  const { ctx } = renderer;
  const bob = Math.sin(state.time * 2 + item.bob) * 4;
  const x = item.x - renderer.cameraX;
  const y = item.y - renderer.cameraY + bob;
  if (x < -40 || x > renderer.canvas.width + 40 || y < -40 || y > renderer.canvas.height + 40) return;
  ctx.fillStyle = 'rgba(245, 197, 66, 0.25)';
  ctx.beginPath();
  ctx.arc(x, y, 26, 0, Math.PI * 2);
  ctx.fill();
  if (item.kind === 'treasure') {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(x - 14, y - 9, 28, 18);
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(x - 6, y - 2, 4, 0, Math.PI * 2);
    ctx.arc(x + 6, y + 2, 4, 0, Math.PI * 2);
    ctx.arc(x + 1, y - 5, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#a8763e';
    ctx.fillRect(x - 13, y - 10, 26, 20);
    ctx.strokeStyle = '#5d3a1a';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 13, y - 10, 26, 20);
    ctx.beginPath();
    ctx.moveTo(x - 13, y);
    ctx.lineTo(x + 13, y);
    ctx.stroke();
  }
}

function drawWake(renderer, wake) {
  const { ctx } = renderer;
  for (const drop of wake) {
    const x = drop.x - renderer.cameraX;
    const y = drop.y - renderer.cameraY;
    ctx.fillStyle = `rgba(191, 232, 239, ${0.5 * (1 - drop.age / 1.4)})`;
    ctx.beginPath();
    ctx.arc(x, y, 3 + drop.age * 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawShipShape(ctx, x, y, heading, hullColor, sailColor, scale, name, flagColor) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);
  ctx.scale(scale, scale);
  ctx.fillStyle = hullColor;
  ctx.beginPath();
  ctx.moveTo(34, 0);
  ctx.quadraticCurveTo(18, -13, -26, -11);
  ctx.quadraticCurveTo(-34, 0, -26, 11);
  ctx.quadraticCurveTo(18, 13, 34, 0);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(-26, -11, 52, 4);
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -34);
  ctx.stroke();
  ctx.fillStyle = sailColor;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.quadraticCurveTo(22, -18, 0, -4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.quadraticCurveTo(-20, -18, 0, -4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = flagColor;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(16, -30);
  ctx.lineTo(0, -25);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  if (name) {
    ctx.fillStyle = '#0b2233';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(name, x, y + 52);
  }
}

function drawCannonArc(renderer, ship, side, ready) {
  const { ctx } = renderer;
  const arc = aimArc(ship, side);
  const x = ship.x - renderer.cameraX;
  const y = ship.y - renderer.cameraY;
  ctx.save();
  ctx.fillStyle = ready ? PALETTE.arcFill : 'rgba(224, 83, 58, 0.16)';
  ctx.strokeStyle = ready ? PALETTE.arcEdge : PALETTE.danger;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.arc(x, y, arc.range, arc.centre - arc.half, arc.centre + arc.half);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawBalls(renderer, balls) {
  const { ctx } = renderer;
  for (const ball of balls) {
    const x = ball.x - renderer.cameraX;
    const y = ball.y - renderer.cameraY;
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 197, 66, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - ball.vx * 0.03, y - ball.vy * 0.03);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
}

function drawSplashes(renderer, splashes) {
  const { ctx } = renderer;
  for (const s of splashes) {
    const x = s.x - renderer.cameraX;
    const y = s.y - renderer.cameraY;
    const progress = s.age / 0.6;
    ctx.strokeStyle = `rgba(191, 232, 239, ${0.9 * (1 - progress)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 6 + progress * 22, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function bar(ctx, x, y, w, h, fraction, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * clamp(fraction, 0, 1), h);
  ctx.strokeStyle = 'rgba(242, 230, 200, 0.6)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h / 2 + 4);
}

function drawHud(renderer, state) {
  const { ctx, canvas } = renderer;
  const ship = state.ship;
  const economy = state.economy;
  panel(ctx, 14, 14, 470, 148);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${NAMES.ship}  ·  ${NAMES.captain}`, 26, 38);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '12px monospace';
  ctx.fillText('CREW & CARGO', 26, 58);
  bar(ctx, 26, 66, 446, 18, ship.hull / CONFIG.playerHullMax, '#4caf6d', `HULL ${Math.ceil(ship.hull)} / ${CONFIG.playerHullMax}`);
  bar(ctx, 26, 90, 446, 18, reloadFraction(state.cannon, economy.crew), '#f5c542', state.cannon.reload <= 0 ? 'CANNONS READY — SPACE TO FIRE' : 'CANNONS LOADING…');
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 14px monospace';
  ctx.fillText(`⚓ Crew ${economy.crew}/${CONFIG.crewMax}    ▣ Cargo ${economy.cargo}/${CONFIG.cargoMax}    ◉ ${economy.doubloons} doubloons`, 26, 132);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '12px monospace';
  ctx.fillText(`Ships sunk: ${economy.shipsSunk}   Score: ${score(economy)}   Goal: ${CONFIG.winDoubloons} doubloons`, 26, 152);
  panel(ctx, canvas.width - 268, 14, 254, 96);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('WIND', canvas.width - 256, 38);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '13px monospace';
  ctx.fillText(windLabel(state.wind), canvas.width - 256, 60);
  const cx = canvas.width - 52;
  const cy = 84;
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 16, 0, Math.PI * 2);
  ctx.stroke();
  const wa = state.wind.direction;
  ctx.strokeStyle = PALETTE.seaFoam;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(wa) * 12, cy - Math.sin(wa) * 12);
  ctx.lineTo(cx + Math.cos(wa) * 12, cy + Math.sin(wa) * 12);
  ctx.stroke();
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '12px monospace';
  ctx.fillText(`Sails ${Math.round(ship.sail * 100)}% · ${Math.round(ship.speed)} kn`, canvas.width - 256, 100);
  panel(ctx, 14, canvas.height - 52, canvas.width - 28, 38);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '13px monospace';
  ctx.fillText(`✦ ${economy.lastEvent}`, 26, canvas.height - 28);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.textAlign = 'right';
  ctx.fillText('← → steer · ↑ ↓ trim sails · SPACE fire · P pause · M mute', canvas.width - 26, canvas.height - 28);
  ctx.textAlign = 'left';
}

function drawCompassRose(renderer, state) {
  const { ctx } = renderer;
  const x = renderer.canvas.width - 60;
  const y = renderer.canvas.height - 110;
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', x, y - 40);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '12px Georgia, serif';
  ctx.fillText('S', x, y + 50);
  ctx.fillText('E', x + 44, y + 4);
  ctx.fillText('W', x - 44, y + 4);
  ctx.restore();
}

function drawTitle(renderer, state) {
  const { ctx, canvas } = renderer;
  ctx.fillStyle = 'rgba(6, 20, 32, 0.62)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('GILDED KANCIL', canvas.width / 2, 170);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText(`A pirate game of wind, cannon and doubloons — ${NAMES.captain}`, canvas.width / 2, 216);
  ctx.font = '17px Georgia, serif';
  ctx.fillText('Sail the Lantern Sea. Sink rival pirates, scoop up treasure,', canvas.width / 2, 280);
  ctx.fillText('trade cargo at Port Lantera, and reach 500 doubloons to become a legend.', canvas.width / 2, 308);
  ctx.fillStyle = PALETTE.seaFoam;
  ctx.font = 'bold 20px monospace';
  ctx.fillText('CLICK OR PRESS ENTER TO SET SAIL', canvas.width / 2, 450);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '15px monospace';
  ctx.fillText('← → / A D steer    ↑ ↓ / W S trim sails    SPACE fire broadside    P pause    M mute', canvas.width / 2, 500);
  ctx.fillText('Fire port or starboard: the cannon arc on the water shows where your balls will fly.', canvas.width / 2, 530);
  ctx.textAlign = 'left';
}

function drawPause(renderer) {
  const { ctx, canvas } = renderer;
  ctx.fillStyle = 'rgba(6, 20, 32, 0.6)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('BECALMED — PAUSED', canvas.width / 2, canvas.height / 2);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '18px monospace';
  ctx.fillText('Press P to sail on.', canvas.width / 2, canvas.height / 2 + 40);
  ctx.textAlign = 'left';
}

function drawEnd(renderer, state, won) {
  const { ctx, canvas } = renderer;
  ctx.fillStyle = 'rgba(6, 20, 32, 0.78)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = won ? PALETTE.gold : PALETTE.danger;
  ctx.font = 'bold 52px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(won ? 'LEGEND OF THE LANTERN SEA!' : 'THE KANCIL GOES DOWN', canvas.width / 2, 260);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '20px Georgia, serif';
  ctx.fillText(
    won
      ? `${NAMES.captain} holds ${state.economy.doubloons} doubloons — the sea sings her name.`
      : `${NAMES.captain} fought bravely. The sea keeps the ${NAMES.ship}.`,
    canvas.width / 2,
    310,
  );
  ctx.font = '18px monospace';
  ctx.fillText(`Score ${score(state.economy)} · Ships sunk ${state.economy.shipsSunk} · Doubloons ${state.economy.doubloons}`, canvas.width / 2, 360);
  ctx.fillText('Press R to sail again.', canvas.width / 2, 420);
  ctx.textAlign = 'left';
}

export function render(renderer, state) {
  const { ctx, canvas } = renderer;
  renderer.cameraX = clamp(state.ship.x - canvas.width / 2, 0, CONFIG.worldWidth - canvas.width);
  renderer.cameraY = clamp(state.ship.y - canvas.height / 2, 0, CONFIG.worldHeight - canvas.height);
  drawSeaBackground(renderer, state);
  drawChartGrid(renderer, state);
  drawWaves(renderer, state);
  for (const isle of state.sea.islands) drawIsland(renderer, isle, state);
  drawPort(renderer, state.sea.port);
  for (const item of state.sea.treasures) {
    if (!item.taken) drawTreasure(renderer, item, state);
  }
  drawWake(renderer, state.ship.wake);
  for (const enemy of state.enemies) {
    drawWake(renderer, enemy.wake);
  }
  if (state.mode === 'playing' || state.mode === 'paused' || state.mode === 'shot') {
    drawCannonArc(renderer, state.ship, state.aimSide, state.cannon.reload <= 0);
  }
  for (const enemy of state.enemies) {
    if (enemy.sunk && enemy.sinkTimer > 1.2) continue;
    const ex = enemy.x - renderer.cameraX;
    const ey = enemy.y - renderer.cameraY;
    const sinking = enemy.sunk ? enemy.sinkTimer * 0.4 : 0;
    ctx.save();
    ctx.globalAlpha = enemy.sunk ? Math.max(0, 1 - enemy.sinkTimer) : 1;
    drawShipShape(ctx, ex, ey + sinking * 20, enemy.heading, enemy.color, enemy.sailColor, 1.05, enemy.shipName, '#1a1a1a');
    ctx.restore();
    if (!enemy.sunk) {
      const hx = ex - 26;
      const hy = ey - 44;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(hx, hy, 52, 6);
      ctx.fillStyle = enemy.hull > 35 ? '#e0533a' : '#f5c542';
      ctx.fillRect(hx, hy, 52 * (enemy.hull / enemy.maxHull), 6);
    }
  }
  const px = state.ship.x - renderer.cameraX;
  const py = state.ship.y - renderer.cameraY;
  drawShipShape(ctx, px, py, state.ship.heading, PALETTE.hullWood, PALETTE.sailCream, 1.3, NAMES.ship, PALETTE.sailRed);
  drawBalls(renderer, state.cannon.balls);
  drawSplashes(renderer, state.splashes);
  drawCompassRose(renderer, state);
  if (state.mode !== 'title') drawHud(renderer, state);
  if (state.mode === 'title') drawTitle(renderer, state);
  if (state.mode === 'paused') drawPause(renderer);
  if (state.mode === 'over') drawEnd(renderer, state, false);
  if (state.mode === 'won') drawEnd(renderer, state, true);
}
