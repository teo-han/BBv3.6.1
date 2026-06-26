import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS } from '../js/core/constants.js';
import { createEmptyBoard } from '../js/core/rules.js';
import { canPlaceWholeSet, generateTray } from '../js/core/dda.js';
import { levelProfile } from '../js/core/levels.js';

assert.equal(DEFAULT_SETTINGS.dda, true);
assert.equal(DEFAULT_SETTINGS.boosters, false);
const board = createEmptyBoard();
for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 3 === 0) board[r][c] = 1;
const profile = levelProfile(44, 'level');
const player = { level: 44, mode: 'level', setCounter: 5, score: 400, moves: 19, lines: 8, drought: 2, invalid: 1, bestCombo: 1, targetLines: profile.targetLines, targetCombo: profile.targetCombo };
const ddaTray = generateTray(board, player, profile, { dda: true, boosters: false });
const fairTray = generateTray(board, player, profile, { dda: false, boosters: false });
assert.equal(ddaTray.length, 3);
assert.equal(fairTray.length, 3);
assert.equal(canPlaceWholeSet(board, ddaTray.map((p) => p.shape)), true);
assert.equal(canPlaceWholeSet(board, fairTray.map((p) => p.shape)), true);
console.log('ddatoggle.v3 passed');
