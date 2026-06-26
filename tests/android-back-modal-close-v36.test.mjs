import assert from 'node:assert/strict';
import { PwaHistoryRouter } from '../js/app/pwaHistoryRouter.js';

let applied;
const router = new PwaHistoryRouter({
  win: { location: { href: 'x' }, addEventListener() {}, removeEventListener() {} },
  history: { pushState() {}, replaceState() {} },
  onApplyState: (state) => { applied = state; }
});
router.current = { route: 'home', modal: 'settings', mode: 'classic', timestamp: 1 };
router.handlePopState({ state: { route: 'home', modal: null, mode: 'classic', timestamp: 2 } });
assert.equal(applied.modal, null);
assert.equal(applied.route, 'home');
console.log('android-back-modal-close-v36 passed');
