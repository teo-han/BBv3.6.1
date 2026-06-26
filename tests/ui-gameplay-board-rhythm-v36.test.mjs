import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync('css/main.css', 'utf8');
assert.match(css, /V3\.6 Phase 2/);
assert.match(css, /--gameplay-board-offset:\s*clamp\(/);
assert.match(css, /\.game-screen \.game-card\s*\{[\s\S]*padding:\s*var\(--gameplay-board-offset\)/);
assert.match(css, /\.game-screen \.tray\s*\{[\s\S]*min-height:\s*clamp\(/);
assert.match(css, /\.game-screen \.tray-piece\s*\{[\s\S]*color-mix/);
console.log('ui-gameplay-board-rhythm-v36 passed');
