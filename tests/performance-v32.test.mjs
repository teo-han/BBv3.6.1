import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { createEmptyBoard } from '../js/core/rules.js';
import { canPlaceWholeSet, generateTray } from '../js/core/dda.js';
import { levelProfile } from '../js/core/levels.js';
import { PERF_TARGETS } from '../js/engine/blockTuning.js';

function scenarioBoard(i) {
  const b = createEmptyBoard();
  if (i % 3 === 1) for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if ((r * 2 + c + i) % 4 === 0) b[r][c] = 1;
  if (i % 3 === 2) { for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) b[r][c] = 1; b[7][7] = 0; b[7][6] = 0; b[6][7] = 0; }
  return b;
}
const times = [];
let whole = 0;
const count = 240;
const startAll = performance.now();
for (let i = 0; i < count; i++) {
  const level = (i % 100) + 1;
  const mode = i % 5 === 0 ? 'endless' : 'level';
  const profile = levelProfile(level, mode);
  const board = scenarioBoard(i);
  const t0 = performance.now();
  const tray = generateTray(board, { level, mode, setCounter: i, score: i * 17, moves: i % 180, lines: i % 50, drought: i % 5, invalid: i % 3, bestCombo: i % 4, targetLines: profile.targetLines, targetCombo: profile.targetCombo }, profile, { dda: i % 6 !== 0, boosters: false });
  times.push(performance.now() - t0);
  if (canPlaceWholeSet(board, tray.map((piece) => piece.shape))) whole++;
}
const elapsed = performance.now() - startAll;
const sorted = times.slice().sort((a, b) => a - b);
const p95 = sorted[Math.floor(sorted.length * 0.95)];
const worst = sorted[sorted.length - 1];
assert.equal(whole, count);
assert.ok(p95 < PERF_TARGETS.activeNodeTrayP95Ms, `v32 p95 ${p95.toFixed(2)}ms should be below ${PERF_TARGETS.activeNodeTrayP95Ms}ms`);
assert.ok(worst < PERF_TARGETS.activeNodeTrayWorstMs, `v32 worst ${worst.toFixed(2)}ms should be below ${PERF_TARGETS.activeNodeTrayWorstMs}ms`);
assert.ok(elapsed < PERF_TARGETS.activeTrayProbeTargetMs240, `v32 active probe ${elapsed.toFixed(1)}ms should be below ${PERF_TARGETS.activeTrayProbeTargetMs240}ms`);
console.log(`performance-v32 passed (${elapsed.toFixed(1)}ms, whole ${whole}/${count}, p95 ${p95.toFixed(2)}ms, worst ${worst.toFixed(2)}ms)`);
