import assert from 'node:assert/strict';
import { DRAG_STATE, DragStateMachine } from '../js/input/dragStateMachine.js';
import { PointerTracker } from '../js/input/pointerTracker.js';
import { SnapCalculator } from '../js/input/snapCalculator.js';
import { adaptiveLift, dragDistanceThreshold } from '../js/input/dragController.js';

const sm = new DragStateMachine();
assert.equal(sm.state, DRAG_STATE.IDLE);
sm.set(DRAG_STATE.PRESS_CANDIDATE);
sm.set(DRAG_STATE.GRABBED);
sm.set(DRAG_STATE.DRAGGING);
sm.set(DRAG_STATE.VALID_PREVIEW);
sm.set(DRAG_STATE.RELEASE_PENDING);
sm.set(DRAG_STATE.COMMITTING);
sm.reset();
assert.equal(sm.state, DRAG_STATE.IDLE);

const tracker = new PointerTracker();
assert.equal(tracker.capture(11), true);
assert.equal(tracker.capture(12), false);
assert.equal(tracker.matches(11), true);
tracker.release();
assert.equal(tracker.active, false);

const renderer = { getBoardMetrics: () => ({ gap: 2, cell: 40, innerLeft: 100, innerTop: 80 }) };
const snapper = new SnapCalculator(renderer, { hysteresisPx: 12 });
let snap = snapper.snap(100, 80, 40, { width: 2, height: 2 });
assert.equal(snap.row, 0);
assert.equal(snap.col, 0);
assert.ok(snap.confidence > 0.95);
snap = snapper.snap(142, 80, 40, { width: 2, height: 2 });
assert.ok(Number.isFinite(snap.confidence));
assert.ok(dragDistanceThreshold(360) <= dragDistanceThreshold(500));
assert.ok(adaptiveLift(32, { width: 5, height: 1 }, 800) > adaptiveLift(32, { width: 2, height: 2 }, 640));
console.log('drag-snap-v33 passed');
