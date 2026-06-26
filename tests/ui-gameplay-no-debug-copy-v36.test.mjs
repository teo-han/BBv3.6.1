import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const hud = readFileSync('js/ui/hud.js', 'utf8');
const game = html.slice(html.indexOf('id="gameShell"'), html.indexOf('id="settingsDialog"'));
assert.doesNotMatch(game, /statusText|status-text|DDA açık|DDA kapalı|parça setleri/i);
assert.doesNotMatch(hud, /statusText|ddaOn|ddaOff|DDA açık|DDA off/i);
assert.doesNotMatch(game, /data-i18n="dda"/);
console.log('ui-gameplay-no-debug-copy-v36 passed');
