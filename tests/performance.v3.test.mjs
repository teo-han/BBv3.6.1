import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { createEmptyBoard } from '../js/core/rules.js';
import { canPlaceWholeSet, generateTray } from '../js/core/dda.js';
import { levelProfile } from '../js/core/levels.js';
import { PERF_TARGETS } from '../js/engine/blockTuning.js';

function scenarioBoard(i) {
  const b = createEmptyBoard();
  if (i % 4 === 1) {
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c + i) % 3 === 0) b[r][c] = (r + c) % 7 + 1;
  } else if (i % 4 === 2) {
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (c < 5 && !(r % 2 === 0 && c === 4)) b[r][c] = 1;
  } else if (i % 4 === 3) {
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) b[r][c] = 1;
    b[7][7] = 0; b[7][6] = 0; b[6][7] = 0;
  }
  return b;
}

const times = [];
const t0 = performance.now();
let errors = 0;
let whole = 0;
const count = 800;
for (let i = 0; i < count; i++) {
  const level = (i % 100) + 1;
  const mode = i % 5 === 0 ? 'endless' : 'level';
  const profile = levelProfile(level, mode);
  const board = scenarioBoard(i);
  const start = performance.now();
  const tray = generateTray(board, { level, mode, setCounter: i, score: i * 13, moves: i % 220, lines: i % 60, drought: i % 6, invalid: i % 4, bestCombo: i % 5, targetLines: profile.targetLines, targetCombo: profile.targetCombo }, profile, { dda: i % 7 !== 0, boosters: false });
  times.push(performance.now() - start);
  if (!tray.length) { errors++; continue; }
  if (canPlaceWholeSet(board, tray.map((p) => p.shape))) whole++;
}
const elapsed = performance.now() - t0;
const sorted = times.slice().sort((a, b) => a - b);
const p95 = sorted[Math.floor(sorted.length * 0.95)];
const worst = sorted[sorted.length - 1];
assert.equal(errors, 0);
assert.equal(whole, count);
assert.ok(elapsed < PERF_TARGETS.trayProbeTargetMs800, `800 tray probe should stay below ${PERF_TARGETS.trayProbeTargetMs800}ms, got ${elapsed.toFixed(1)}ms`);
assert.ok(whole / count >= PERF_TARGETS.wholeSetTargetRatio, `whole-set ratio should be >= ${PERF_TARGETS.wholeSetTargetRatio}`);
assert.ok(p95 < PERF_TARGETS.nodeTrayP95Ms, `p95 tray generation should stay below ${PERF_TARGETS.nodeTrayP95Ms}ms, got ${p95.toFixed(2)}ms`);
assert.ok(worst < PERF_TARGETS.nodeTrayWorstMs, `worst tray generation should stay below ${PERF_TARGETS.nodeTrayWorstMs}ms, got ${worst.toFixed(2)}ms`);
console.log(`performance.v3 passed (${elapsed.toFixed(1)}ms, whole ${whole}/${count}, p95 ${p95.toFixed(2)}ms, worst ${worst.toFixed(2)}ms)`);
