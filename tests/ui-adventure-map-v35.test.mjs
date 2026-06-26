import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const main = readFileSync('js/main.js', 'utf8');
const adventure = readFileSync('js/ui/screens/adventureMapScreen.js', 'utf8');
const detail = readFileSync('js/ui/screens/levelDetailScreen.js', 'utf8');
const css = readFileSync('css/main.css', 'utf8');

for (const id of ['adventureScreen', 'adventureChapterList', 'levelDetailDialog', 'levelDetailStart']) assert.match(html, new RegExp(`id="${id}"`));
assert.match(main, /new AdventureMapScreen/);
assert.match(main, /new LevelDetailScreen/);
assert.match(main, /function startAdventureLevel/);
assert.match(adventure, /buildAdventureChapters/);
assert.match(detail, /buildLevelDetail/);
assert.match(css, /\.chapter-card/);
assert.match(css, /\.level-node/);
console.log('ui-adventure-map-v35 passed');
