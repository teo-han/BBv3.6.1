import assert from 'node:assert/strict';
import { buildAdventureChapters, buildLevelDetail, recordAdventureResult } from '../js/core/adventureProgress.js';

const saveData = { currentLevel: 12, completedLevels: { 5: true }, levelStars: { 5: 3 } };
const chapters = buildAdventureChapters(saveData);
assert.equal(chapters.length, 10);
assert.equal(chapters[0].levels.length, 10);
assert.equal(chapters[1].levels[1].level, 12);
assert.equal(chapters[1].levels[1].status, 'current');
assert.equal(chapters[1].levels[2].status, 'locked');

const detail = buildLevelDetail(12, saveData);
assert.equal(detail.level, 12);
assert.equal(detail.locked, false);
assert.ok(detail.profile.targetLines > 0);

const recorded = recordAdventureResult(saveData, { mode: 'level', runKind: 'adventure', status: 'complete', level: 12, score: 9999, bestCombo: 4, profile: detail.profile });
assert.equal(recorded.completedLevels[12], true);
assert.equal(recorded.currentLevel, 13);
assert.ok(recorded.levelStars[12] >= 1);
console.log('adventure-progress-v35 passed');
