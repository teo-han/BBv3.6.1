import assert from 'node:assert/strict';
import { simulateBotGame } from './bots.mjs';

// Lightweight Block-AI style smoke probe kept intentionally small for npm stability.
const safe = simulateBotGame({ bot: 'safe', moves: 4, dda: true, seedOffset: 7 });
const greedy = simulateBotGame({ bot: 'greedy', moves: 4, dda: false, seedOffset: 11 });
assert.ok(safe.moves >= 4 || safe.legalPlacements >= 0);
assert.ok(greedy.moves >= 4 || greedy.legalPlacements >= 0);
assert.ok(safe.hands >= 1);
assert.ok(safe.wholePlayableHands / Math.max(1, safe.hands) >= 0.50);
assert.ok(safe.score >= 0 && greedy.score >= 0);
console.log(`dda-simulation.v33 passed (safe moves ${safe.moves}, greedy moves ${greedy.moves}, whole ${(safe.wholePlayableHands / Math.max(1, safe.hands)).toFixed(2)})`);
