import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS } from '../js/core/constants.js';
import { generateTray, canPlaceWholeSet } from '../js/core/dda.js';
import { levelProfile } from '../js/core/levels.js';
import { createEmptyBoard, hasAnyMove } from '../js/core/rules.js';

for (let level = 1; level <= 100; level += 5) {
  const board = createEmptyBoard();
  const profile = levelProfile(level, 'level');
  const player = { level, mode: 'level', setCounter: level * 3, score: level * 100, moves: level, lines: 0, drought: 0, invalid: 0, bestCombo: 0, targetLines: profile.targetLines, targetCombo: profile.targetCombo };
  const tray = generateTray(board, player, profile, { ...DEFAULT_SETTINGS, dda: true });
  assert.equal(tray.length, 3, `level ${level} should produce 3 pieces`);
  assert.equal(hasAnyMove(board, tray), true, `level ${level} should be playable`);
  assert.equal(canPlaceWholeSet(board, tray.map((p) => p.shape)), true, `level ${level} whole set should be playable`);
}

const packed = createEmptyBoard();
for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) packed[r][c] = 1;
packed[7][7] = 0;
const profile = levelProfile(80, 'endless');
const rescue = generateTray(packed, { level: 80, mode: 'endless', setCounter: 77, score: 5000, moves: 140, lines: 80, drought: 4, invalid: 0, bestCombo: 2, targetLines: 999999, targetCombo: 0 }, profile, { ...DEFAULT_SETTINGS, dda: true });
assert.equal(rescue.length, 3);
assert.equal(hasAnyMove(packed, rescue), true);
assert.equal(canPlaceWholeSet(packed, rescue.map((p) => p.shape)), true);

const ddaOn = generateTray(createEmptyBoard(), { level: 40, mode: 'level', setCounter: 2, score: 0, moves: 20, lines: 5, drought: 3, invalid: 0, bestCombo: 0, targetLines: 40, targetCombo: 3 }, levelProfile(40, 'level'), { ...DEFAULT_SETTINGS, dda: true });
const ddaOff = generateTray(createEmptyBoard(), { level: 40, mode: 'level', setCounter: 2, score: 0, moves: 20, lines: 5, drought: 3, invalid: 0, bestCombo: 0, targetLines: 40, targetCombo: 3 }, levelProfile(40, 'level'), { ...DEFAULT_SETTINGS, dda: false });
assert.equal(ddaOn.length, 3);
assert.equal(ddaOff.length, 3);
assert.notDeepEqual(ddaOn.map((p) => p.shape.name), ddaOff.map((p) => p.shape.name), 'DDA toggle should affect generation seed/policy');
console.log('generator.v2 passed');
