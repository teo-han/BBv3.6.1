import assert from 'node:assert/strict';
import { PwaHistoryRouter } from '../js/app/pwaHistoryRouter.js';

let applied;
const router = new PwaHistoryRouter({
  win: { location: { href: 'x' }, addEventListener() {}, removeEventListener() {} },
  history: { pushState() {}, replaceState() {} },
  onApplyState: (state) => { applied = state; }
});
router.current = { route: 'themes', modal: null, mode: 'classic', timestamp: 1 };
router.handlePopState({ state: { route: 'home', modal: null, mode: 'classic', timestamp: 2 } });
assert.equal(applied.route, 'home');
assert.equal(applied.modal, null);
console.log('android-back-subscreen-home-v36 passed');
