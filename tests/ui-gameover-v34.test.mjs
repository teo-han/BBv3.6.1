import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rewardSummary } from '../js/ui/screens/rewardScreen.js';

const html = readFileSync('index.html', 'utf8');
const main = readFileSync('js/main.js', 'utf8');
const result = readFileSync('js/ui/screens/resultScreen.js', 'utf8');

for (const id of ['resultDialog', 'resultIcon', 'resultScoreValue', 'resultBestValue', 'resultLinesValue', 'resultComboValue', 'resultRewardTitle', 'resultHome']) {
  assert.match(html, new RegExp(`id="${id}"`));
}
assert.match(main, /new ResultScreen/);
assert.match(result, /rewardSummary/);
assert.match(result, /onHome/);
assert.equal(rewardSummary({ status: 'complete', level: 3 }).titleKey, 'levelReward');
assert.equal(rewardSummary({ status: 'gameOver', score: 120, lines: 2 }).titleKey, 'runSummary');
console.log('ui-gameover-v34 passed');
