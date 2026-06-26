import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const drag = readFileSync('js/input/dragController.js', 'utf8');
const machine = readFileSync('js/input/dragStateMachine.js', 'utf8');
const snap = readFileSync('js/input/snapCalculator.js', 'utf8');
const pointer = readFileSync('js/input/pointerTracker.js', 'utf8');
assert.match(drag, /DragStateMachine/);
assert.match(machine, /class DragStateMachine/);
assert.match(snap, /class SnapCalculator/);
assert.match(pointer, /class PointerTracker/);
assert.match(machine, /PRESS_CANDIDATE/);
assert.match(drag, /dragDistanceThreshold/);
assert.match(drag, /adaptiveLift/);
assert.match(drag, /lastSnapKey/);
assert.match(drag, /pointercancel/);
console.log('drag-state-v32 passed');
