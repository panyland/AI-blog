#!/usr/bin/env node
// Usage: npm run new "My post title" [-- --tags ml,math] [--stage optimization]
import { mkdirSync, writeFileSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const tagsIdx = args.indexOf('--tags');
const tags = tagsIdx >= 0 ? args.splice(tagsIdx, 2)[1].split(',').map((t) => t.trim()) : [];
const stageIdx = args.indexOf('--stage');
const stage = stageIdx >= 0 ? args.splice(stageIdx, 2)[1] : undefined;
const title = args.join(' ').trim();

if (!title) {
  console.error('Usage: npm run new "My post title" [-- --tags ml,math] [--stage optimization]');
  process.exit(1);
}

// Stage slugs live in src/consts.ts; read them from there so the two can't drift apart.
const stages = [...readFileSync(join('src', 'consts.ts'), 'utf8').matchAll(/slug: '([^']+)'/g)].map((m) => m[1]);
if (stage !== undefined && !stages.includes(stage)) {
  console.error(`Unknown stage "${stage}". Pick one of: ${stages.join(', ')}`);
  process.exit(1);
}

const slug = title
  .toLowerCase()
  .normalize('NFKD')
  .replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '');

const dir = join('src', 'content', 'posts', slug);
const file = join(dir, 'index.md');

if (existsSync(file)) {
  console.error(`Already exists: ${file}`);
  process.exit(1);
}

const date = new Date().toISOString().slice(0, 10);
// Posts are read in the order they are written: the new one goes after every existing post.
const postsDir = join('src', 'content', 'posts');
const order = 1 + Math.max(0, ...readdirSync(postsDir).map((d) => join(postsDir, d, 'index.md')).filter(existsSync)
  .map((f) => Number(readFileSync(f, 'utf8').match(/^order: (\d+)$/m)?.[1] ?? 0)));
const frontmatter = `---
title: ${JSON.stringify(title)}
date: ${date}
order: ${order}
description: ""
tags: [${tags.join(', ')}]
${stage ? `stage: ${stage}\n` : ''}draft: true
---

<!--
Write prose normally. Where you want something generated, drop in a placeholder and run /fill in Claude Code:
  [[math: softmax of z_i over K classes]]          display math ([[math inline: ...]] inside a sentence)
  [[table: model vs parameters vs accuracy]]        markdown table
  [[code python: stable softmax with numpy]]        code block
  [[plot: three gaussians with different sigma]]    figure, drawn by figures/<name>.py
  [[fig: ./photo.jpg, what the reader should see]]  existing image with a caption
Published posts (draft: false) can't contain placeholders: the build stops and names them.
-->

Write here.
`;

mkdirSync(join(dir, 'figures'), { recursive: true });
writeFileSync(file, frontmatter);
console.log(`Created ${file}`);
