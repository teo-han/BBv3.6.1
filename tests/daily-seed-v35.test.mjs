import assert from 'node:assert/strict';
import { buildDailyChallenge, dailyProgress, recordDailyResult, startDailyRun } from '../js/services/dailyService.js';

const a = buildDailyChallenge(new Date('2026-06-20T10:00:00Z'));
const b = buildDailyChallenge(new Date('2026-06-20T23:00:00Z'));
const c = buildDailyChallenge(new Date('2026-06-21T00:00:00Z'));
assert.equal(a.key, '2026-06-20');
assert.equal(a.seed, b.seed);
assert.notEqual(a.seed, c.seed);
assert.ok(['lines', 'score'].includes(a.objectiveType));

let saveData = startDailyRun({}, a);
assert.equal(saveData.lastDaily, a.key);
assert.equal(saveData.daily[a.key].attempts, 1);

saveData = recordDailyResult(saveData, { runKind: 'daily', dailyDate: a.key, status: 'complete', score: 2400, lines: 31, bestCombo: 4 });
const progress = dailyProgress(saveData, a);
assert.equal(progress.completed, true);
assert.equal(progress.bestScore, 2400);
assert.equal(progress.bestLines, 31);
assert.equal(progress.bestCombo, 4);
assert.equal(progress.streak, 1);
console.log('daily-seed-v35 passed');
