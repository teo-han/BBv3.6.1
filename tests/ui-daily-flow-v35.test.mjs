import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const main = readFileSync('js/main.js', 'utf8');
const daily = readFileSync('js/ui/screens/dailyScreen.js', 'utf8');
const service = readFileSync('js/services/dailyService.js', 'utf8');

for (const id of ['dailyBestValue', 'dailyStreakValue', 'dailyRewardValue']) assert.match(html, new RegExp(`id="${id}"`));
assert.match(main, /buildDailyChallenge/);
assert.match(main, /startDailyRun/);
assert.match(main, /recordDailyResult/);
assert.match(main, /engine\.startDaily\(challenge\)/);
assert.match(daily, /dailyProgress/);
assert.match(daily, /formatToday/);
assert.match(service, /hashSeed\('daily-v35'/);
console.log('ui-daily-flow-v35 passed');
