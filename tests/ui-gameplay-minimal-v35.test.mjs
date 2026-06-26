import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const css = readFileSync('css/main.css', 'utf8');
const hud = readFileSync('js/ui/hud.js', 'utf8');

const game = html.slice(html.indexOf('id="gameShell"'), html.indexOf('id="settingsDialog"'));
assert.match(game, /class="gameplay-topbar"/);
assert.doesNotMatch(game, /class="brand"/);
assert.doesNotMatch(game, /class="mode-tabs"/);
assert.match(game, /id="scoreValue"/);
assert.match(game, /id="bestValue"/);
assert.match(game, /id="boardWrap"/);
assert.match(game, /id="tray"/);
assert.match(css, /V3\.5 Phase 1/);
assert.match(css, /\.game-screen \.mode-tabs/);
assert.match(css, /\.score-hero/);
assert.match(hud, /setText/);
assert.doesNotMatch(hud, /levelMode/);
assert.doesNotMatch(hud, /endlessMode/);
console.log('ui-gameplay-minimal-v35 passed');
