import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const jsFiles = walk(join(root, 'js'), '.js').map(rel);
const testEntries = walk(join(root, 'tests'), '.mjs').map(rel);
const graph = new Map([...walk(join(root, 'js'), '.js'), ...walk(join(root, 'tests'), '.mjs')].map((file) => [rel(file), deps(file)]));
const reachable = new Set();
const stack = ['js/main.js', ...testEntries];
while (stack.length) {
  const item = stack.pop();
  if (reachable.has(item)) continue;
  reachable.add(item);
  for (const dep of graph.get(item) ?? []) stack.push(dep);
}
// Modules that are intentionally designed to be imported on-demand
const IGNORE = new Set([
  // List intentionally-new modules before they're imported
]);
const orphans = jsFiles.filter((file) => !reachable.has(file) && !IGNORE.has(file));
assert.deepEqual(orphans, [], `orphan JS modules found: ${orphans.join(', ')}`);
console.log('no-orphan-modules-v35 passed');

function walk(dir, ext) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...walk(path, ext));
    else if (path.endsWith(ext)) out.push(path);
  }
  return out;
}
function rel(path) { return normalize(path).replace(root + '/', ''); }
function deps(file) {
  const text = readFileSync(file, 'utf8');
  const found = [];
  const re = /(?:import|export)\s+(?:[^'";]+?\s+from\s+)?['"]([^'"]+)['"]/g;
  for (const match of text.matchAll(re)) {
    const spec = match[1];
    if (!spec.startsWith('.')) continue;
    let target = normalize(join(dirname(file), spec));
    if (!/\.(js|mjs)$/.test(target)) {
      if (existsSync(`${target}.js`)) target = `${target}.js`;
      else if (existsSync(`${target}.mjs`)) target = `${target}.mjs`;
    }
    found.push(rel(target));
  }
  return found;
}
