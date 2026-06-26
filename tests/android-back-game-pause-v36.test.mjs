import assert from 'node:assert/strict';
import { PwaHistoryRouter } from '../js/app/pwaHistoryRouter.js';

const pushes = [];
let pause = 0;
let applied;
const router = new PwaHistoryRouter({
  win: { location: { href: 'x' }, addEventListener() {}, removeEventListener() {} },
  history: { pushState: (state) => pushes.push(state), replaceState() {} },
  onPauseRequest: () => { pause += 1; },
  onApplyState: (state) => { applied = state; }
});
router.current = { route: 'game', modal: null, mode: 'endless', timestamp: 1 };
router.handlePopState({ state: { route: 'home', modal: null, mode: 'classic', timestamp: 2 } });
assert.equal(pause, 1);
assert.equal(applied.route, 'game');
assert.equal(applied.modal, 'pause');
assert.ok(pushes.length >= 2, 'router restores game guard and pushes pause state');
console.log('android-back-game-pause-v36 passed');
