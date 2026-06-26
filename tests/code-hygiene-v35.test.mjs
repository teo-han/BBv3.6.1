import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

function files(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) files(path, out);
    else if (/\.(js|mjs|css|html)$/.test(name)) out.push(path);
  }
  return out;
}

for (const file of files('.')) {
  const text = readFileSync(file, 'utf8');
  for (const marker of ['TO' + 'DO', 'FIX' + 'ME', 'HA' + 'CK', 'X' + 'XX']) {
    assert.equal(text.includes(marker), false, `${file} should not contain stale marker ${marker}`);
  }
}
const css = readFileSync('css/main.css', 'utf8');
assert.doesNotMatch(css, /\.theme-card \{\s*\.theme-card \{/);
const main = readFileSync('js/main.js', 'utf8');
assert.doesNotMatch(main, /getElementById\('levelModeButton'\)/);
assert.doesNotMatch(main, /getElementById\('endlessModeButton'\)/);
console.log('code-hygiene-v35 passed');
