import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const i18n = readFileSync('js/ui/i18n.js', 'utf8');
const settings = html.slice(html.indexOf('id="settingsDialog"'), html.indexOf('id="levelDetailDialog"'));
assert.match(settings, /data-i18n="smartDifficulty"/);
assert.match(settings, /data-i18n="smartDifficultyNote"/);
assert.match(i18n, /smartDifficulty:\s*'Akıllı zorluk'/);
assert.match(i18n, /smartDifficultyNote:\s*'Parça setleri tahtaya göre dengelenir\.'/);
assert.match(i18n, /boosterNote:\s*'Boosterlar kapalı başlar\. Reklamlı kurtarma zorunlu değildir\.'/);
assert.doesNotMatch(settings, />DDA</);
console.log('ui-settings-copy-v36 passed');
