#!/usr/bin/env node
// Usage: npm run shorts -- <post-slug | slug/nn | short-folder> ... [--draft]
// For each Short (src/content/posts/<slug>/shorts/<nn-idea>/ with storyboard.yaml + scene.py):
//   1. scripts/voice.py   narration audio, timings.json, captions.ass
//   2. manim              renders the Short scene from scene.py
//   3. ffmpeg             burns in captions, adds the soundtrack -> out/short.mp4
// --silent swaps the TTS for silence (checks timing for free).
// --draft renders at low quality (480x854, 15 fps) for a quick look, into out/short-draft.mp4.
import { readdirSync, existsSync, statSync } from 'node:fs';
import { join, resolve, basename } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = join('src', 'content', 'posts');
const py = existsSync('.venv/bin/python') ? '.venv/bin/python' : 'python3';
const args = process.argv.slice(2);
const draft = args.includes('--draft');
const voiceEnv = args.includes('--silent') ? { VOICE_PROVIDER: 'silent' } : {};

const isShort = (d) => existsSync(join(d, 'storyboard.yaml'));
const shortsIn = (postDir) => {
  const dir = join(postDir, 'shorts');
  return existsSync(dir)
    ? readdirSync(dir).map((n) => join(dir, n)).filter((d) => statSync(d).isDirectory() && isShort(d)).sort()
    : [];
};
const resolveTarget = (a) => {
  if (isShort(a)) return [a];
  if (existsSync(a)) return shortsIn(a);
  const [slug, nn] = a.split('/');
  const all = shortsIn(join(root, slug));
  return nn ? all.filter((d) => basename(d).startsWith(nn)) : all;
};

const targets = args.filter((a) => !a.startsWith('--')).flatMap(resolveTarget);
if (targets.length === 0) {
  console.log('No shorts found. Give a post slug, slug/nn or a short folder.');
  process.exit(1);
}

const step = (cmd, cmdArgs, env = {}) =>
  spawnSync(cmd, cmdArgs, { stdio: 'inherit', env: { ...process.env, ...env } }).status === 0;

let failed = 0;
for (const short of targets) {
  console.log(`\n== ${short}`);
  const out = join(short, 'out');
  const media = join(out, 'media');
  if (!existsSync(join(short, 'scene.py'))) {
    console.log('FAIL no scene.py yet (storyboard only; run /shorts render to write it)');
    failed++;
    continue;
  }
  const ok =
    step(py, ['scripts/voice.py', short], voiceEnv) &&
    step(py, ['-m', 'manim', 'render', ...(draft ? ['-ql'] : ['-qh', '--fps', '30']), '--disable_caching', '--progress_bar', 'none',
      '--media_dir', media, '-o', 'scene', join(short, 'scene.py'), 'Short'],
      { PYTHONPATH: resolve('scripts') });
  const video = ok && findVideo(media);
  const final = join(out, draft ? 'short-draft.mp4' : 'short.mp4');
  const muxed =
    video &&
    step('ffmpeg', ['-y', '-v', 'error', '-i', video, '-i', join(out, 'narration.wav'),
      '-vf', `subtitles=${join(out, 'captions.ass').replace(/[:\\']/g, '\\$&')}`,
      '-c:v', 'libx264', '-preset', draft ? 'veryfast' : 'slow', '-crf', '18', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', final]);
  console.log(`${muxed ? 'ok  ' : 'FAIL'} ${muxed ? final : short}`);
  if (!muxed) failed++;
}
process.exit(failed ? 1 : 0);

function findVideo(dir) {
  const hits = [];
  const walk = (d) => readdirSync(d, { withFileTypes: true }).forEach((e) => {
    const p = join(d, e.name);
    if (e.isDirectory() && e.name !== 'partial_movie_files') walk(p);
    else if (e.name === 'scene.mp4') hits.push(p);
  });
  if (existsSync(dir)) walk(dir);
  return hits.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];
}
