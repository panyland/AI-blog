import type { CollectionEntry } from 'astro:content';
import { STAGES } from '../consts';

export type Stage = (typeof STAGES)[number];
export type StageSlug = Stage['slug'];
type Post = CollectionEntry<'posts'>;

export function stageOf(post: Post): { stage: Stage; index: number } | undefined {
  const index = STAGES.findIndex((stage) => stage.slug === post.data.stage);
  return index < 0 ? undefined : { stage: STAGES[index], index };
}

/** Posts in a stage, oldest first: the order to read them in. */
export function postsInStage(posts: Post[], slug: StageSlug): Post[] {
  return posts
    .filter((post) => post.data.stage === slug)
    .sort((a, b) => a.data.date.valueOf() - b.data.date.valueOf());
}

/** The note to read after this one: the next in its stage, else the first of the next stage that has any. */
export function nextOnPath(posts: Post[], post: Post): Post | undefined {
  const current = stageOf(post);
  if (!current) return undefined;
  const same = postsInStage(posts, current.stage.slug);
  const after = same[same.findIndex((p) => p.id === post.id) + 1];
  if (after) return after;
  for (const stage of STAGES.slice(current.index + 1)) {
    const first = postsInStage(posts, stage.slug)[0];
    if (first) return first;
  }
  return undefined;
}

/** The artwork style for a post: its stage's, or a stable pick for posts off the path. */
export function artFor(post: Post): StageSlug {
  return stageOf(post)?.stage.slug ?? STAGES[Math.floor(rng(post.id)() * STAGES.length)].slug;
}

/** Seeded PRNG (mulberry32 over an FNV hash) so generated artwork is identical on every build. */
export function rng(seed: string): () => number {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), h | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
