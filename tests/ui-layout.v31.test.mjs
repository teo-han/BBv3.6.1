import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const css = readFileSync('css/main.css', 'utf8');
assert.match(html, /id="hapticToggle"/);
assert.match(html, /id="effectSelect"/);
assert.match(html, /id="reducedMotionToggle"/);
assert.match(css, /--board-size:\s*min\(92vw,\s*52dvh,\s*430px\)/);
assert.match(css, /max-width:\s*380px/);
assert.match(css, /max-height:\s*calc\(100dvh/);
console.log('ui-layout.v31 passed');
