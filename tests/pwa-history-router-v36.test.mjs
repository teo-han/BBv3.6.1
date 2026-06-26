import assert from 'node:assert/strict';
import { PwaHistoryRouter, normalizeRouteState, sameRouteState } from '../js/app/pwaHistoryRouter.js';

function makeRouter(now = () => 1000) {
  const calls = { add: 0, remove: 0, apply: [], push: [], replace: [] };
  const win = {
    location: { href: 'https://example.test/game' },
    addEventListener: (type) => { if (type === 'popstate') calls.add += 1; },
    removeEventListener: (type) => { if (type === 'popstate') calls.remove += 1; }
  };
  const history = {
    pushState: (state) => calls.push.push(state),
    replaceState: (state) => calls.replace.push(state)
  };
  const router = new PwaHistoryRouter({ win, history, now, onApplyState: (state) => calls.apply.push(state) });
  return { router, calls };
}

assert.deepEqual(normalizeRouteState({ route: 'bad', modal: 'bad', mode: '' }).route, 'home');
assert.equal(sameRouteState({ route: 'home' }, { route: 'home', timestamp: 999 }), true);

const { router, calls } = makeRouter();
router.start({ route: 'home', mode: 'classic' });
assert.equal(calls.replace.length, 1);
assert.equal(calls.push.length, 1, 'start arms a single home back guard');
assert.equal(calls.add, 1);
router.navigate({ route: 'modes' });
assert.equal(router.current.route, 'modes');
assert.equal(router.current.modal, null);
router.openModal('settings');
assert.equal(router.current.modal, 'settings');
router.closeModal({ replace: true });
assert.equal(router.current.modal, null);
router.destroy();
assert.equal(calls.remove, 1);
console.log('pwa-history-router-v36 passed');
