import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEFAULT_SETTINGS } from '../js/core/constants.js';
import { TOUCH_TARGET, normalizeAccessibilitySettings, accessibilityClassList } from '../js/ui/accessibilitySettings.js';

assert.equal(TOUCH_TARGET.minCssPx, 48);
assert.equal(TOUCH_TARGET.recommendedGapCssPx, 8);
assert.equal(DEFAULT_SETTINGS.highContrast, false);
assert.equal(DEFAULT_SETTINGS.colorblind, false);
assert.equal(DEFAULT_SETTINGS.largerText, false);
assert.equal(DEFAULT_SETTINGS.uiScale, 'normal');
assert.equal(DEFAULT_SETTINGS.strongerGrid, false);

const normalized = normalizeAccessibilitySettings({ highContrast: 1, colorblind: 'yes', uiScale: 'huge', effects: 'bad', haptics: false });
assert.equal(normalized.highContrast, true);
assert.equal(normalized.colorblind, true);
assert.equal(normalized.uiScale, 'normal');
assert.equal(normalized.effects, 'normal');
assert.equal(normalized.haptics, false);

const classes = accessibilityClassList({ highContrast: true, colorblind: true, largerText: true, uiScale: 'large', strongerGrid: true, reducedMotion: true, effects: 'low' });
assert.ok(classes.includes('a11y-high-contrast'));
assert.ok(classes.includes('a11y-colorblind'));
assert.ok(classes.includes('a11y-large-text'));
assert.ok(classes.includes('a11y-strong-grid'));
assert.ok(classes.includes('a11y-reduced-motion'));
assert.ok(classes.includes('ui-scale-large'));
assert.ok(classes.includes('effects-low'));

const html = readFileSync('index.html', 'utf8');
const css = readFileSync('css/main.css', 'utf8');
for (const id of ['highContrastToggle', 'colorblindToggle', 'largerTextToggle', 'uiScaleSelect', 'strongerGridToggle']) {
  assert.match(html, new RegExp(`id="${id}"`));
}
assert.match(css, /--touch-target:\s*48px/);
assert.match(css, /min-height:\s*var\(--touch-target\)/);
assert.match(css, /data-colorblind="on"/);
assert.match(css, /a11y-large-text/);
assert.match(css, /a11y-strong-grid/);
console.log('ui-accessibility-v34 passed');
