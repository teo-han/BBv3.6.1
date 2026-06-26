import assert from 'node:assert/strict';
import { createEmptyBoard } from '../js/core/rules.js';
import { canPlaceWholeSet, generateTray } from '../js/core/dda.js';
import { levelProfile } from '../js/core/levels.js';

function packedBoard() {
  const board = createEmptyBoard();
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) board[r][c] = 1;
  board[7][7] = 0; board[7][6] = 0; board[6][7] = 0;
  return board;
}
const profile = levelProfile(90, 'endless');
const board = packedBoard();
const tray = generateTray(board, { level: 90, mode: 'endless', setCounter: 17, score: 4000, moves: 155, lines: 90, drought: 5, invalid: 1, bestCombo: 3, targetLines: profile.targetLines, targetCombo: profile.targetCombo }, profile, { dda: true, boosters: false });
assert.equal(tray.length, 3);
assert.equal(tray.some((p) => p.shape.size <= 3), true, 'near-lock board should include at least one small rescue-capable shape');
assert.equal(canPlaceWholeSet(board, tray.map((p) => p.shape)), true);
console.log('fairness.v3 passed');
