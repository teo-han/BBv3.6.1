import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const listenerBag = readFileSync('js/ui/listenerBag.js', 'utf8');
const main = readFileSync('js/main.js', 'utf8');
const drag = readFileSync('js/input/dragController.js', 'utf8');

assert.match(listenerBag, /class ListenerBag/);
assert.match(listenerBag, /removeEventListener/);
assert.match(listenerBag, /destroy\(\)/);
assert.match(main, /new ListenerBag\(\)/);
assert.match(main, /appListeners\.listen/);
assert.match(main, /function destroyApp\(\)/);
assert.match(main, /dragController\.destroy\(\)/);
assert.match(main, /window\.BlockBurstApp/);
assert.match(drag, /this\.listeners = new ListenerBag\(\)/);
assert.match(drag, /destroy\(\)/);
assert.match(drag, /this\.listeners\.destroy\(\)/);
console.log('lifecycle-cleanup-v35 passed');
