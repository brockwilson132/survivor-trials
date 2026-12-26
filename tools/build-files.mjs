// node tools/build-files.mjs [folder] : writes files.json, the list of game files and their hashes that sw.js uses. Run it last, before every publish.
// node tools/build-files.mjs --check  : changes nothing; fails if files.json is out of date.
import fs from 'fs'; import path from 'path'; import { createHash } from 'crypto';
const args = process.argv.slice(2), check = args.includes('--check'), root = path.resolve(args.find(a => a[0] !== '-') || path.join(import.meta.dirname, '..'));
const SKIP_DIRS = new Set(['tools', 'shots', 'docs', 'node_modules']), SKIP_FILES = new Set(['sw.js', 'files.json']), KEEP = /\.(html|js|mjs|css|json|wasm|png|jpg|svg|webp|woff2|bin)$/i;
const sha = b => createHash('sha256').update(b).digest('hex'), files = {}; let bytes = 0;
(function walk(dir) {
  for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)) {
    const p = dir ? dir + '/' + e.name : e.name; if (e.name[0] === '.') continue;
    if (e.isDirectory()) { if (dir || !SKIP_DIRS.has(e.name)) walk(p); } else if (e.isFile() && KEEP.test(e.name) && !SKIP_FILES.has(p)) { const b = fs.readFileSync(path.join(root, p)); files[p] = sha(b); bytes += b.length; }
  }
})('');
if (!files['index.html']) { console.error('No index.html in ' + root); process.exit(1); }
const text = JSON.stringify({ version: sha(JSON.stringify(files)).slice(0, 16), files }, null, 1) + '\n', out = path.join(root, 'files.json'), old = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
const said = `${Object.keys(files).length} files, ${(bytes / 1e6).toFixed(1)} MB, version ${JSON.parse(text).version}`;
if (check) { console.log(old === text ? 'files.json is up to date: ' + said : 'files.json is out of date. Run: node tools/build-files.mjs'); process.exitCode = old === text ? 0 : 1; } else { if (old !== text) fs.writeFileSync(out, text); console.log((old === text ? 'No change: ' : 'Wrote files.json: ') + said); }
