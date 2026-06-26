import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const main = readFileSync('js/main.js', 'utf8');
const i18n = readFileSync('js/ui/i18n.js', 'utf8');

assert.match(html, /id="homePlayButton"/);
assert.match(html, /data-i18n="play"/);
assert.match(main, /onPlay:\s*\(\) => startGame\(\)/);
assert.match(main, /engine\.saveData\.hasPlayed = true/);
assert.match(main, /showScreen\('game'\)/);
assert.match(main, /homeScreen\.render/);
assert.match(i18n, /continueRun/);
assert.match(i18n, /play: 'Oyna'/);
console.log('ui-first-play-v34 passed');
