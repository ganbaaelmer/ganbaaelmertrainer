// node tools/build.mjs   Rebuilds the pages from data/trainers.json. The admin page does the same on publish.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../admin/pages.js';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const [path, text] of build(JSON.parse(readFileSync(process.argv[2] || join(root, 'data/trainers.json'), 'utf8')))) { const f = join(process.argv[3] || root, path); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, text); console.log(path, text.length); }
