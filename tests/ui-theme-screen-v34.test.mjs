import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { THEME_NAMES } from '../js/ui/themeTokens.js';

const html = readFileSync('index.html', 'utf8');
const css = readFileSync('css/main.css', 'utf8');
const screen = readFileSync('js/ui/screens/themeScreen.js', 'utf8');
const main = readFileSync('js/main.js', 'utf8');

assert.match(html, /id="themeScreen"/);
assert.match(html, /id="themeCardList"/);
assert.match(screen, /THEME_NAMES/);
assert.match(screen, /replaceChildren/);
assert.match(screen, /dataset\.themeCard/);
assert.match(main, /function updateTheme\(theme\)/);
assert.match(main, /new ThemeScreen/);
for (const theme of THEME_NAMES) {
  assert.match(screen, new RegExp(`themeName_\\$\\{name\\}|themeName_`));
}
assert.match(css, /\.theme-card/);
assert.match(css, /\.theme-preview-board/);
assert.match(css, /\.theme-card\.selected/);
console.log('ui-theme-screen-v34 passed');
