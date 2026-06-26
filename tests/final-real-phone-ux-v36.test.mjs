import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const css = readFileSync('css/main.css', 'utf8');
const main = readFileSync('js/main.js', 'utf8');
const mode = readFileSync('js/ui/screens/modeScreen.js', 'utf8');
const theme = readFileSync('js/ui/screens/themeScreen.js', 'utf8');

assert.doesNotMatch(html, /bottom-nav[\s\S]*data-target-screen="home"/);
assert.match(main, /PwaHistoryRouter/);
assert.match(main, /homeSettingsButton/);
assert.match(mode, /saveData\.bestEndless/);
assert.doesNotMatch(mode, /4382/);
assert.match(theme, /themeLivePreview/);
assert.match(css, /\.theme-live-preview/);
assert.match(css, /\.mode-chip-row/);
console.log('final-real-phone-ux-v36 passed');
