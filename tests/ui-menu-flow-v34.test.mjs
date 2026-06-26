import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const main = readFileSync('js/main.js', 'utf8');
const css = readFileSync('css/main.css', 'utf8');
const home = readFileSync('js/ui/screens/homeScreen.js', 'utf8');
const mode = readFileSync('js/ui/screens/modeScreen.js', 'utf8');
const daily = readFileSync('js/ui/screens/dailyScreen.js', 'utf8');

for (const id of ['homeScreen', 'modeScreen', 'dailyScreen', 'gameShell', 'homePlayButton', 'homeModesButton', 'homeDailyButton']) {
  assert.match(html, new RegExp(`id="${id}"`));
}
assert.match(html, /data-target-screen="modes"/);
assert.match(html, /data-play-mode="endless"/);
assert.match(html, /data-play-mode="level"/);
assert.match(html, /data-play-mode="daily"/);
assert.match(main, /function showScreen\(name\)/);
assert.match(main, /function startGame\(\)/);
assert.match(main, /saveData\.hasPlayed/);
assert.match(main, /new HomeScreen/);
assert.match(main, /new ModeScreen/);
assert.match(main, /new DailyScreen/);
assert.match(home, /continueRun/);
assert.match(mode, /data-play-mode/);
assert.match(daily, /formatToday/);
assert.match(css, /\.home-screen/);
assert.match(css, /\.bottom-nav/);
assert.match(css, /\.mode-card/);
console.log('ui-menu-flow-v34 passed');
