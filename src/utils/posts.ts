import { getCollection } from 'astro:content';

/** All posts, newest first (by writing order). Drafts are visible in `npm run dev` only. */
export async function getPosts() {
  const posts = await getCollection('posts', ({ data }) => import.meta.env.DEV || !data.draft);
  return posts.sort((a, b) => b.data.order - a.data.order);
}

/** Minutes to read, ignoring code and display math. */
export function readingTime(body = ''): number {
  const words = body.replace(/```[\s\S]*?```|\$\$[\s\S]*?\$\$/g, '').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}
