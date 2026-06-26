import assert from 'node:assert/strict';
import fs from 'node:fs';
const css = fs.readFileSync('css/main.css', 'utf8');
assert.match(css, /--board-size:\s*min\(/);
assert.match(css, /max-width:\s*420px/);
assert.match(css, /max-width:\s*380px/);
assert.match(css, /preview-mega-clear/);
assert.match(css, /drag-invalid/);
console.log('mobile-layout.v3 passed');
