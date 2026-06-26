import assert from 'node:assert/strict';
import { GameEngine } from '../js/core/state.js';

const calls = [];
const storage = { saveProgress(data) { this.last = structuredClone(data); }, loadProgress() { return {}; } };
const audio = { play(id) { calls.push(id); } };
const i18n = { t(key) { return key; } };
const engine = new GameEngine({ settings: { language: 'tr', sound: false, dda: true, boosters: false }, saveData: { currentLevel: 1, lastMode: 'level' }, storage, audio, i18n });
assert.equal(engine.state.status, 'playing');
assert.equal(engine.state.boosters.hint, 0, 'boosters remain disabled by default');
const pieceIndex = engine.state.tray.findIndex((p) => p?.shape);
assert.notEqual(pieceIndex, -1);
let placed = false;
for (let r = 0; r < 8 && !placed; r++) {
  for (let c = 0; c < 8 && !placed; c++) placed = engine.tryPlace(pieceIndex, r, c);
}
assert.equal(placed, true, 'GameEngine must route a legal drop through the reducer');
assert.equal(engine.state.moves, 1);
assert.equal(engine.state.tray[pieceIndex], null);
assert.ok(storage.last, 'reducer result persisted through GameEngine facade');
assert.ok(calls.includes('place') || calls.includes('clear') || calls.includes('bigClear'));
console.log('reducer.v3 passed');
