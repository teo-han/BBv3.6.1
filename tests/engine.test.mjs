import assert from 'node:assert/strict';
import { createEmptyBoard, canPlace, placeAndClear, hasAnyMove } from '../js/core/rules.js';
import { analyzeBoard, placementEvals } from '../js/core/analyzer.js';
import { generateTray, canPlaceWholeSet } from '../js/core/dda.js';
import { levelProfile } from '../js/core/levels.js';
import { SHAPES } from '../js/core/shapes.js';

const board = createEmptyBoard();
const dot = SHAPES.find((s) => s.name === 'dot');
const h2 = SHAPES.find((s) => s.name === 'h2');
assert.equal(canPlace(board, dot, 0, 0), true);
assert.equal(canPlace(board, h2, 0, 7), false);

for (let c = 0; c < 7; c++) board[0][c] = 1;
const result = placeAndClear(board, dot, 0, 7, 2);
assert.equal(result.lineCount, 1);
assert.equal(result.board[0].every((v) => v === 0), true);

const metrics = analyzeBoard(createEmptyBoard(), SHAPES.slice(0, 6));
assert.equal(metrics.emptyCount, 64);
assert.equal(metrics.danger >= 0 && metrics.danger <= 1, true);

const evals = placementEvals(createEmptyBoard(), h2);
assert.equal(evals.length > 0, true);

for (let level = 1; level <= 100; level += 7) {
  const fresh = createEmptyBoard();
  const profile = levelProfile(level, 'level');
  const tray = generateTray(fresh, { level, mode: 'level', setCounter: level, score: 0, moves: 0, lines: 0, drought: 0, invalid: 0, bestCombo: 0, targetLines: profile.targetLines }, profile, { dda: true });
  assert.equal(tray.length, 3);
  assert.equal(hasAnyMove(fresh, tray), true);
  assert.equal(canPlaceWholeSet(fresh, tray.map((p) => p.shape)), true);
}

const packed = createEmptyBoard();
for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) packed[r][c] = 1;
packed[7][7] = 0;
const profile = levelProfile(80, 'endless');
const rescueTray = generateTray(packed, { level: 80, mode: 'endless', setCounter: 11, score: 1200, moves: 70, lines: 40, drought: 3, invalid: 0, bestCombo: 2, targetLines: 999999 }, profile, { dda: true });
assert.equal(rescueTray.length > 0, true);
assert.equal(hasAnyMove(packed, rescueTray), true);

console.log('All Block Burst core tests passed.');
