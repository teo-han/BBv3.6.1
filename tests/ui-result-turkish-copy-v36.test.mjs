import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const i18n = readFileSync('js/ui/i18n.js', 'utf8');
const result = readFileSync('js/ui/screens/resultScreen.js', 'utf8');
assert.match(i18n, /playAgain:\s*'Tekrar Oyna'/);
assert.match(i18n, /homeMenuShort:\s*'Ana Menü'/);
assert.match(i18n, /linesCleared:\s*'Çizgi'/);
assert.match(result, /lines\\b\/g, 'çizgi'/);
assert.doesNotMatch(i18n.slice(0, i18n.indexOf('en:')), /0 lines/);
console.log('ui-result-turkish-copy-v36 passed');
