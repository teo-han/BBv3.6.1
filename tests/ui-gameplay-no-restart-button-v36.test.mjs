import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const main = readFileSync('js/main.js', 'utf8');
const game = html.slice(html.indexOf('id="gameShell"'), html.indexOf('id="settingsDialog"'));
assert.doesNotMatch(game, /id="restartButton"/);
assert.doesNotMatch(game, /class="action-row"/);
assert.doesNotMatch(main, /restartButton/);
assert.match(html, /id="pauseRestartButton"/);
console.log('ui-gameplay-no-restart-button-v36 passed');
