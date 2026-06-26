import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const css = readFileSync('css/main.css', 'utf8');
const screen = readFileSync('js/ui/screens/settingsScreen.js', 'utf8');
const main = readFileSync('js/main.js', 'utf8');

for (const category of ['gameplay', 'controls', 'visual', 'accessibility']) {
  assert.match(html, new RegExp(`data-settings-category="${category}"`));
  assert.match(html, new RegExp(`data-setting-category="${category}"`));
}
assert.match(css, /\.settings-category-tabs/);
assert.match(css, /\.settings-tab\.active/);
assert.match(screen, /showCategory\(category\)/);
assert.match(screen, /data-setting-category/);
assert.match(main, /new SettingsScreen/);
console.log('ui-settings-categories-v34 passed');
