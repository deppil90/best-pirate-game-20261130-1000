// main.js — bootstrap: build the game state on the canvas, start the loop,
// and expose the state for play-testing (window.__game) so a headless
// browser can check the ship moves, the cannons fire and the HUD updates.
import { createGame, startLoop } from './game.js';
import { CONFIG } from './config.js';

const canvas = document.getElementById('game');
canvas.width = CONFIG.canvasWidth;
canvas.height = CONFIG.canvasHeight;

const game = createGame(canvas);
window.__game = game;
window.__errors = [];
window.addEventListener('error', (event) => {
  window.__errors.push(String(event.message || event.error));
});
startLoop(game);
