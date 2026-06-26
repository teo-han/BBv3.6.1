import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const css = readFileSync('css/main.css', 'utf8');
const settings = html.slice(html.indexOf('id="settingsDialog"'), html.indexOf('id="levelDetailDialog"'));
assert.ok((settings.match(/role="switch"/g) ?? []).length >= 8, 'checkbox controls should be switch-like');
assert.match(css, /\.setting-line input\[type="checkbox"\]\.switch-input/);
assert.match(css, /appearance:\s*none/);
assert.match(css, /\.settings-tab\s*\{[\s\S]*color:\s*color-mix/);
console.log('ui-settings-toggle-v36 passed');
