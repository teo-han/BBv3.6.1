import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { computeGameplayLayoutContract } from '../js/ui/layoutMetrics.js';

const phones = [
  { viewportWidth: 360, viewportHeight: 740 },
  { viewportWidth: 390, viewportHeight: 844 },
  { viewportWidth: 412, viewportHeight: 915, safeTop: 24, safeBottom: 24 }
];
for (const viewport of phones) {
  const contract = computeGameplayLayoutContract(viewport);
  assert.ok(contract.boardIsSquare);
  assert.ok(contract.fits, `layout should fit ${JSON.stringify(viewport)} with ${JSON.stringify(contract)}`);
  assert.ok(contract.boardWidthRatio >= 0.86 && contract.boardWidthRatio <= 0.95, `phone board ratio off ${contract.boardWidthRatio}`);
  assert.ok(contract.boardDominance >= 0.38 && contract.boardDominance <= 0.56, `board dominance off ${contract.boardDominance}`);
  assert.ok(contract.touchTargetsPass);
}
const tablet = computeGameplayLayoutContract({ viewportWidth: 768, viewportHeight: 1024, safeTop: 0, safeBottom: 0 });
assert.ok(tablet.fits);
assert.ok(tablet.gameplayColumnWidth <= 480, 'tablet should keep gameplay column controlled instead of stretching board across screen');
assert.ok(tablet.boardSize <= 440);
const html = readFileSync('index.html', 'utf8');
const css = readFileSync('css/main.css', 'utf8');
assert.match(html, /id="homeScreen"/);
assert.match(html, /id="gameShell"/);
assert.match(css, /safe-area-inset-bottom/);
assert.match(css, /game-screen\.shell/);
console.log('visual-layout-contract-v35 passed');
