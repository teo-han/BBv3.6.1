import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const result = readFileSync('js/ui/screens/resultScreen.js', 'utf8');
const resultHtml = html.slice(html.indexOf('id="resultDialog"'), html.indexOf('id="pauseDialog"'));
assert.match(resultHtml, /id="resultRestart"[\s\S]*data-i18n="playAgain"/);
assert.match(resultHtml, /id="resultHome"[\s\S]*data-i18n="homeMenuShort"/);
assert.match(resultHtml, /id="resultNext"[\s\S]*class="primary-button hidden"/);
assert.match(result, /const showNext = complete && state\.mode === 'level'/);
assert.match(result, /classList\.toggle\('hidden', !showNext\)/);
console.log('ui-result-no-duplicate-actions-v36 passed');
