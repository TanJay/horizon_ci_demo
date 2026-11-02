'use strict';

// Syntax-checks every JavaScript file in the project with `node --check`.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const DIRS = ['src', 'test', 'scripts'];

function collect(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return collect(full);
    return entry.name.endsWith('.js') ? [full] : [];
  });
}

const files = DIRS.flatMap((d) => collect(path.join(ROOT, d))).sort();
let failed = 0;

for (const file of files) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (err) {
    failed += 1;
    process.stderr.write(err.stderr ? err.stderr.toString() : String(err));
  }
}

console.log(`lint: checked ${files.length} files, ${failed} with errors`);
process.exit(failed ? 1 : 0);
