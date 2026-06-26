import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { THEME_NAMES, THEME_TOKENS, applyThemeTokens, normalizeThemeName, themeSkinName } from '../js/ui/themeTokens.js';
import { ThemeManager } from '../js/ui/themeManager.js';

assert.deepEqual(THEME_NAMES, ['premiumClassic', 'cozyWood', 'jewel', 'heartPet', 'highContrast']);
for (const name of THEME_NAMES) {
  assert.ok(THEME_TOKENS[name].css['--board-bg'], `${name} must define board bg`);
  assert.ok(THEME_TOKENS[name].css['--board-cell'], `${name} must define board cell`);
  assert.ok(THEME_TOKENS[name].skin, `${name} must define a block skin`);
}
assert.equal(normalizeThemeName('missing'), 'premiumClassic');
assert.equal(normalizeThemeName('cozyWood'), 'cozyWood');
assert.equal(normalizeThemeName('cozyWood', true), 'highContrast');
assert.equal(themeSkinName('jewel'), 'jewelGloss');

const root = {
  style: { values: {}, setProperty(key, value) { this.values[key] = value; } },
  dataset: {}
};
applyThemeTokens(root, { theme: 'heartPet', colorblind: true, uiScale: 'large', effects: 'low' });
assert.equal(root.dataset.theme, 'heartPet');
assert.equal(root.dataset.colorblind, 'on');
assert.equal(root.dataset.effects, 'low');
assert.equal(root.dataset.uiScale, 'large');
assert.equal(root.style.values['--board-bg'], THEME_TOKENS.heartPet.css['--board-bg']);

const manager = new ThemeManager({ root });
const snap = manager.apply({ theme: 'jewel', highContrast: true, strongerGrid: true });
assert.equal(snap.theme, 'highContrast');
assert.equal(snap.skin, 'flatHighContrast');
assert.equal(root.dataset.grid, 'strong');

const html = readFileSync('index.html', 'utf8');
const css = readFileSync('css/main.css', 'utf8');
assert.match(html, /id="themeSelect"/);
assert.match(html, /value="premiumClassic"/);
assert.match(html, /value="highContrast"/);
assert.match(css, /data-theme/);
assert.match(css, /skin-jewelGloss/);
assert.match(css, /skin-heartTile/);
assert.match(css, /skin-flatHighContrast/);
console.log('ui-theme-v34 passed');
