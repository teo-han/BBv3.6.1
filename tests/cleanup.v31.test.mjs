import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const state = readFileSync('js/core/state.js', 'utf8');
const reducer = readFileSync('js/engine/blockStateReducer.js', 'utf8');
const generator = readFileSync('js/engine/blockPieceGenerator.js', 'utf8');
const renderer = readFileSync('js/render/renderer.js', 'utf8');
const performanceTest = readFileSync('tests/performance.v3.test.mjs', 'utf8');

assert.match(state, /blockEngineFacade\.js/);
assert.match(reducer, /makeTelemetrySnapshot/);
assert.match(performanceTest, /PERF_TARGETS/);
assert.match(performanceTest, /p95/);
assert.match(performanceTest, /worst/);
assert.doesNotMatch(generator, /routeCountFull/);
assert.match(renderer, /analyzeForPreview/);
assert.match(reducer, /remainingTrayShapes/);
assert.match(renderer, /remainingTray/);
console.log('cleanup.v31 passed');
