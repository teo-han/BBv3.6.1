import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const screen = readFileSync('js/ui/screens/modeScreen.js', 'utf8');
const i18n = readFileSync('js/ui/i18n.js', 'utf8');

for (const mode of ['endless', 'level', 'daily', 'relax']) {
  assert.match(html, new RegExp(`data-mode-meta="${mode}"`));
}
assert.match(screen, /renderModeMetadata\(saveData\)/);
assert.match(screen, /saveData\.bestEndless/);
assert.match(screen, /bestEndless = Number\(saveData\.bestEndless \?\? 0\)/);
assert.doesNotMatch(screen, /4382/);
assert.match(screen, /buildLevelDetail/);
assert.match(screen, /formatDailyTarget/);
assert.match(i18n, /hundredLevels/);
assert.match(i18n, /lowTempo/);
assert.match(i18n, /reducedEffectsChip/);
console.log('ui-mode-metadata-v36 passed');
