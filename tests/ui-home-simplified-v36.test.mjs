import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const home = readFileSync('js/ui/screens/homeScreen.js', 'utf8');
const css = readFileSync('css/main.css', 'utf8');

const homeSection = html.match(/<section id="homeScreen"[\s\S]*?<\/section>/)?.[0] ?? '';
assert.doesNotMatch(homeSection, /bottom-nav/);
assert.match(homeSection, /id="homeSettingsButton"/);
assert.match(homeSection, /id="homePlayButton"/);
assert.match(homeSection, /id="homeDailyButton"/);
assert.match(homeSection, /id="homeModesButton"/);
assert.match(homeSection, /id="homeThemesButton"/);
assert.match(home, /homeSettingsButton/);
assert.match(home, /onOpenScreen\('settings'\)/);
assert.match(css, /\.home-topbar/);
console.log('ui-home-simplified-v36 passed');
