import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readdirSync, statSync } from 'node:fs';

const root = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const allSourceFiles = [...walk(join(root, 'js'), '.js'), ...walk(join(root, 'tests'), '.mjs')];
const exportCache = new Map();

for (const file of allSourceFiles) {
  const text = readFileSync(file, 'utf8');
  for (const item of importsAndReExports(text)) {
    if (!item.spec.startsWith('.')) continue;
    const target = resolveModule(file, item.spec);
    assert.ok(existsSync(target), `${rel(file)} imports missing module ${item.spec}`);
    if (item.names?.length) {
      const exported = collectExports(target);
      for (const name of item.names) {
        assert.ok(exported.has(name), `${rel(file)} imports { ${name} } from ${rel(target)}, but target does not export it`);
      }
    }
  }
}

console.log('import-contract-v35 passed');

function* walk(dir, ext) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* walk(path, ext);
    else if (path.endsWith(ext)) yield path;
  }
}

function rel(path) {
  return normalize(path).replace(root + '/', '');
}

function resolveModule(file, spec) {
  let target = normalize(join(dirname(file), spec));
  if (!/\.(js|mjs)$/.test(target)) {
    if (existsSync(`${target}.js`)) target = `${target}.js`;
    else if (existsSync(`${target}.mjs`)) target = `${target}.mjs`;
  }
  return target;
}

function importsAndReExports(text) {
  const items = [];
  const importRe = /import\s+([^'";]+?)\s+from\s+['"]([^'"]+)['"]/g;
  const exportFromRe = /export\s+(\*|\{[^}]+\})\s+from\s+['"]([^'"]+)['"]/g;
  const sideEffectRe = /import\s+['"]([^'"]+)['"]/g;
  for (const match of text.matchAll(importRe)) {
    items.push({ spec: match[2], names: parseImportNames(match[1]) });
  }
  for (const match of text.matchAll(exportFromRe)) {
    items.push({ spec: match[2], names: match[1] === '*' ? [] : parseExportNames(match[1]) });
  }
  for (const match of text.matchAll(sideEffectRe)) items.push({ spec: match[1], names: [] });
  return items;
}

function collectExports(file, seen = new Set()) {
  const key = normalize(file);
  if (exportCache.has(key)) return exportCache.get(key);
  if (seen.has(key)) return new Set();
  seen.add(key);
  const text = readFileSync(key, 'utf8');
  const out = new Set();
  for (const match of text.matchAll(/export\s+(?:async\s+)?(?:function|class|const|let|var)\s+([A-Za-z_$][\w$]*)/g)) out.add(match[1]);
  for (const match of text.matchAll(/export\s+\{([^}]+)\}(?:\s+from\s+['"]([^'"]+)['"])?/g)) {
    if (match[2]) {
      const target = resolveModule(key, match[2]);
      const targetExports = collectExports(target, seen);
      for (const name of parseExportNames(`{${match[1]}}`)) {
        if (targetExports.has(name)) out.add(name);
      }
    } else {
      for (const name of parseExportNames(`{${match[1]}}`)) out.add(name);
    }
  }
  for (const match of text.matchAll(/export\s+\*\s+from\s+['"]([^'"]+)['"]/g)) {
    const target = resolveModule(key, match[1]);
    for (const name of collectExports(target, seen)) out.add(name);
  }
  exportCache.set(key, out);
  return out;
}

function parseImportNames(clause) {
  const brace = clause.match(/\{([^}]+)\}/);
  if (!brace) return [];
  return brace[1].split(',').map((part) => part.trim().split(/\s+as\s+/)[0].trim()).filter(Boolean);
}

function parseExportNames(clause) {
  const inner = clause.replace(/^\{/, '').replace(/\}$/, '');
  return inner.split(',').map((part) => {
    const [left, right] = part.trim().split(/\s+as\s+/);
    return (right ?? left).trim();
  }).filter(Boolean);
}
