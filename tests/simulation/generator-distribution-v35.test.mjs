import assert from 'node:assert/strict';
import { createEmptyBoard } from '../../js/core/rules.js';
import { generateTray, canPlaceWholeSet } from '../../js/core/dda.js';
import { levelProfile } from '../../js/core/levels.js';
import { TAG } from '../../js/core/shapes.js';

function scenarioBoard(i) {
  const board = createEmptyBoard();
  if (i % 4 === 1) for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c + i) % 4 === 0) board[r][c] = 1;
  if (i % 4 === 2) for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (r < 5 && !(c === 7 && r % 2 === 0)) board[r][c] = 1;
  if (i % 4 === 3) { for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) board[r][c] = 1; board[7][7] = 0; board[7][6] = 0; board[6][7] = 0; board[6][6] = 0; }
  return board;
}

const count = 180;
const signatures = [];
const shapeCounts = new Map();
let whole = 0;
let heavyTriples = 0;
let consecutiveSame = 0;
let previous = '';
for (let i = 0; i < count; i++) {
  const level = (i % 100) + 1;
  const mode = i % 6 === 0 ? 'endless' : 'level';
  const profile = levelProfile(level, mode);
  const board = scenarioBoard(i);
  const tray = generateTray(board, { level, mode, setCounter: i * 17, score: i * 29, moves: i % 160, lines: i % 42, drought: i % 5, invalid: i % 3, bestCombo: i % 4, targetLines: profile.targetLines, targetCombo: profile.targetCombo }, profile, { dda: i % 5 !== 0, boosters: false });
  const shapes = tray.map((piece) => piece.shape);
  const signature = shapes.map((shape) => shape.name).join('|');
  if (signature === previous) consecutiveSame++;
  previous = signature;
  signatures.push(signature);
  for (const shape of shapes) shapeCounts.set(shape.name, (shapeCounts.get(shape.name) ?? 0) + 1);
  if (shapes.every((shape) => shape.tag === TAG.HEAVY)) heavyTriples++;
  if (canPlaceWholeSet(board, shapes)) whole++;
}
const uniqueRate = new Set(signatures).size / signatures.length;
const totalPieces = count * 3;
const maxShapeShare = Math.max(...shapeCounts.values()) / totalPieces;
assert.ok(whole / count >= 0.995, `whole-set ratio low ${whole}/${count}`);
assert.ok(uniqueRate >= 0.42, `tray unique rate too low ${uniqueRate.toFixed(3)}`);
assert.ok(maxShapeShare <= 0.18, `one shape dominates distribution: ${maxShapeShare.toFixed(3)}`);
assert.ok(heavyTriples / count <= 0.08, `heavy triple rate too high ${(heavyTriples / count).toFixed(3)}`);
assert.ok(consecutiveSame <= 2, `consecutive identical trays too high ${consecutiveSame}`);
console.log(`generator-distribution-v35 passed (whole ${whole}/${count}, unique ${uniqueRate.toFixed(3)}, maxShare ${maxShapeShare.toFixed(3)}, heavyTriples ${heavyTriples})`);
