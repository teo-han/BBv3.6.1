import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync('css/main.css', 'utf8');
const screen = readFileSync('js/ui/screens/themeScreen.js', 'utf8');
const i18n = readFileSync('js/ui/i18n.js', 'utf8');

assert.match(screen, /theme-selected-check/);
assert.match(screen, /aria-pressed/);
assert.match(screen, /defaultTheme/);
assert.match(screen, /accessibilityBadge/);
assert.match(screen, /selectedTheme/);
assert.match(css, /\.theme-card\.selected/);
assert.match(css, /\.theme-selected-check/);
assert.match(i18n, /defaultTheme: 'Varsayılan'/);
assert.match(i18n, /accessibilityBadge: 'Erişilebilir'/);
console.log('ui-theme-selected-state-v36 passed');
