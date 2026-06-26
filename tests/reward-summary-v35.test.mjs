import assert from 'node:assert/strict';
import { rewardItemsFor, rewardSummary } from '../js/services/rewardService.js';

const daily = rewardSummary({ runKind: 'daily', dailyDate: '2026-06-20', status: 'complete', score: 2000, lines: 20 }, { daily: { '2026-06-20': { completed: true } }, dailyStreak: 3 });
assert.equal(daily.titleKey, 'dailyCompleteReward');
assert.ok(daily.rewards.length >= 2);

const level = rewardItemsFor({ mode: 'level', runKind: 'adventure', status: 'complete', level: 10, score: 3000, lines: 32 });
assert.equal(level[0].titleKey, 'chapterChest');

const run = rewardSummary({ mode: 'endless', status: 'gameOver', score: 500, lines: 8, bestCombo: 2 });
assert.equal(run.titleKey, 'runSummary');
console.log('reward-summary-v35 passed');
