import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const files = [...walk('js'), 'index.html', 'css/main.css'].filter((file) => /\.(js|mjs|css|html)$/.test(file));
let source = '';
for (const file of files) source += `\n/* ${file} */\n${readFileSync(file, 'utf8')}`;

const staleMarkerPattern = new RegExp(['TO' + 'DO', 'FIX' + 'ME', 'HA' + 'CK', 'X' + 'XX'].join('|'));
assert.doesNotMatch(source, staleMarkerPattern, 'final source should not contain stale code markers');
assert.doesNotMatch(source, /debugger\b|eval\s*\(|new Function\b/, 'final source should not contain debugger/eval/new Function');
assert.doesNotMatch(source, /innerHTML\s*=/, 'final source should not assign innerHTML');
assert.doesNotMatch(source, /insertAdjacentHTML|createContextualFragment/, 'final source should not use unsafe HTML insertion APIs');
assert.doesNotMatch(source, /Math\.random/, 'final source should avoid Math.random; use deterministic RNG helpers');
assert.match(source, /removeEventListener/, 'final source should include cleanup path with removeEventListener');
assert.match(readFileSync('package.json', 'utf8'), /test:phase3|sim:stress|audit/, 'package should expose phase/stress/audit scripts');
console.log('final-static-audit-v35 passed');

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...walk(path));
    else out.push(path);
  }
  return out;
}
