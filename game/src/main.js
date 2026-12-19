// Entry point: reads URL options, creates the game, and either runs the title flow or stages a shot.
import { createGame } from './game.js';
import { readQuery } from './core/settings.js';
import { runShot } from './shots/shot-director.js';

const query = readQuery(window.location.search);
const game = createGame({ seed: query.seed });
window.__suncurrent = game;

if (query.shot) {
  runShot(game, query.shot);
} else {
  game.boot();
}
