const assert = require('assert');
const fs = require('fs');
const path = require('path');

console.log('--- WishSync Dashboard Wiring Test ---');

const publicDir = path.join(__dirname, '..', 'src', 'public');
const js = fs.readFileSync(path.join(publicDir, 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(publicDir, 'index.html'), 'utf8');

// Ids can come from the static page or from templates that app.js renders itself
const htmlIds = new Set([
  ...[...html.matchAll(/\bid=["']([^"']+)["']/g)].map(m => m[1]),
  ...[...js.matchAll(/\bid=["']([A-Za-z][\w-]*)["']/g)].map(m => m[1])
]);
const usedIds = [...new Set([...js.matchAll(/getElementById\(\s*['"]([^'"]+)['"]\s*\)/g)].map(m => m[1]))];

// 1. Every id the script looks up must exist in the page
const missing = usedIds.filter(id => !htmlIds.has(id));
assert.deepStrictEqual(missing, [], `app.js references ids missing from index.html: ${missing.join(', ')}`);
console.log(`   OK: all ${usedIds.length} element ids used by app.js exist in index.html.`);

// 2. No duplicate ids in the page (would make lookups ambiguous)
const allHtmlIds = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map(m => m[1]);
const dupes = allHtmlIds.filter((id, i) => allHtmlIds.indexOf(id) !== i);
assert.deepStrictEqual([...new Set(dupes)], [], `Duplicate ids in index.html: ${[...new Set(dupes)].join(', ')}`);
console.log('   OK: no duplicate ids in index.html.');

// 3. No top-level const/let declared twice in the script (a SyntaxError in browsers)
const declared = [...js.matchAll(/^(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=/gm)].map(m => m[1]);
const dupDecl = [...new Set(declared.filter((n, i) => declared.indexOf(n) !== i))];
assert.deepStrictEqual(dupDecl, [], `Duplicate top-level declarations in app.js: ${dupDecl.join(', ')}`);
console.log('   OK: no duplicate top-level declarations in app.js.');

console.log('\n>>> Dashboard wiring tests passed successfully! <<<');
