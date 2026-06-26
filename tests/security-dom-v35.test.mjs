import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

function files(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) files(path, out);
    else if (/\.(js|mjs|html)$/.test(name)) out.push(path);
  }
  return out;
}

const sources = files('js').concat(['index.html']);
for (const file of sources) {
  const text = readFileSync(file, 'utf8');
  assert.doesNotMatch(text, /innerHTML\s*=/, `${file} should not assign innerHTML`);
  assert.doesNotMatch(text, /insertAdjacentHTML|createContextualFragment|eval\s*\(|new Function|debugger/, `${file} should avoid unsafe dynamic code/HTML`);
}
const renderer = readFileSync('js/render/renderer.js', 'utf8');
assert.match(renderer, /replaceChildren\(\)/);
console.log('security-dom-v35 passed');
