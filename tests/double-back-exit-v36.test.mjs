import assert from 'node:assert/strict';
import { PwaHistoryRouter } from '../js/app/pwaHistoryRouter.js';

let time = 1000;
let prompts = 0;
let exits = 0;
const router = new PwaHistoryRouter({
  win: { location: { href: 'x' }, addEventListener() {}, removeEventListener() {} },
  history: { pushState() {}, replaceState() {} },
  now: () => time,
  onHomeBackPrompt: () => { prompts += 1; },
  onExitAllowed: () => { exits += 1; }
});
router.current = { route: 'home', modal: null, mode: 'classic', timestamp: 1 };
router.handlePopState({ state: { route: 'home', modal: null, mode: 'classic', timestamp: 2 } });
time += 1000;
router.handlePopState({ state: { route: 'home', modal: null, mode: 'classic', timestamp: 3 } });
assert.equal(prompts, 1);
assert.equal(exits, 1);
console.log('double-back-exit-v36 passed');
