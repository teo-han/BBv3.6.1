import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { createEmptyBoard } from '../js/core/rules.js';
import { canPlaceWholeSet, generateTray } from '../js/core/dda.js';
import { levelProfile } from '../js/core/levels.js';
import { PERF_TARGETS } from '../js/engine/blockTuning.js';

function scenarioBoard(i) {
  const b = createEmptyBoard();
  if (i % 5 === 1) for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if ((r * 3 + c + i) % 5 === 0) b[r][c] = 1;
  if (i % 5 === 2) for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (c < 4 && (r + c) % 2 === 0) b[r][c] = 1;
  if (i % 5 === 3) for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (r < 6 && c < 6 && !((r + c) % 4 === 0)) b[r][c] = 1;
  if (i % 5 === 4) { for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) b[r][c] = 1; b[7][7] = 0; b[7][6] = 0; b[6][7] = 0; }
  return b;
}

const count = 320;
const times = [];
let whole = 0;
const t0 = performance.now();
for (let i = 0; i < count; i++) {
  const level = (i % 100) + 1;
  const mode = i % 7 === 0 ? 'endless' : 'level';
  const profile = levelProfile(level, mode);
  const board = scenarioBoard(i);
  const start = performance.now();
  const tray = generateTray(board, { level, mode, setCounter: i * 13, score: i * 31, moves: i % 200, lines: i % 60, drought: i % 7, invalid: i % 4, bestCombo: i % 5, targetLines: profile.targetLines, targetCombo: profile.targetCombo }, profile, { dda: i % 6 !== 0, boosters: false, effects: 'low' });
  times.push(performance.now() - start);
  if (canPlaceWholeSet(board, tray.map((piece) => piece.shape))) whole++;
}
const elapsed = performance.now() - t0;
const sorted = times.slice().sort((a, b) => a - b);
const p95 = sorted[Math.floor(sorted.length * 0.95)];
const worst = sorted[sorted.length - 1];
assert.equal(whole, count);
assert.ok(elapsed < Math.max(11000, PERF_TARGETS.trayProbeTargetMs800 * 0.50), `v35 320 tray probe too slow ${elapsed.toFixed(1)}ms`);
assert.ok(p95 < Math.max(80, PERF_TARGETS.activeNodeTrayP95Ms + 20), `v35 p95 ${p95.toFixed(2)}ms`);
assert.ok(worst < Math.max(260, PERF_TARGETS.activeNodeTrayWorstMs), `v35 worst ${worst.toFixed(2)}ms`);
console.log(`performance-v35 passed (${elapsed.toFixed(1)}ms, whole ${whole}/${count}, p95 ${p95.toFixed(2)}ms, worst ${worst.toFixed(2)}ms)`);
