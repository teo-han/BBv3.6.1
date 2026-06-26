import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const css = readFileSync('css/main.css', 'utf8');
const screen = readFileSync('js/ui/screens/themeScreen.js', 'utf8');

assert.match(html, /id="themeLivePreview"/);
assert.match(screen, /renderLivePreview\(themeName\)/);
assert.match(screen, /theme-live-board/);
assert.match(screen, /sample-block/);
assert.match(screen, /THEME_TOKENS\[themeName\]/);
assert.match(css, /\.theme-live-preview/);
assert.match(css, /\.theme-live-board/);
assert.match(css, /\.theme-live-copy/);
console.log('ui-theme-live-preview-v36 passed');
