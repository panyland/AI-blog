#!/usr/bin/env node
// Usage: npm run figures [-- <post-slug | post-folder | figures/x.py> ...]
// Runs figure scripts (src/content/posts/*/figures/*.py) with scripts/plotstyle.py importable. Files starting with _ are
// shared helpers for the other scripts, not figures.
import { readdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = join('src', 'content', 'posts');
const scriptsIn = (postDir) => {
  const dir = join(postDir, 'figures');
  return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.py') && !f.startsWith('_')).map((f) => join(dir, f)) : [];
};

const args = process.argv.slice(2);
const targets = args.length
  ? args.flatMap((a) => (a.endsWith('.py') ? [a] : scriptsIn(existsSync(a) ? a : join(root, a))))
  : readdirSync(root).flatMap((slug) => scriptsIn(join(root, slug)));

if (targets.length === 0) console.log('No figure scripts found.');

let failed = 0;
for (const script of targets) {
  const run = spawnSync('python3', [script], {
    stdio: 'inherit',
    env: { ...process.env, PYTHONPATH: resolve('scripts') },
  });
  console.log(`${run.status === 0 ? 'ok  ' : 'FAIL'} ${script}`);
  if (run.status !== 0) failed++;
}
process.exit(failed ? 1 : 0);
