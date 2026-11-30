import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { STAGES } from './consts';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: ({ image }) => z.object({
    title: z.string(),
    date: z.coerce.date(),
    order: z.number().int(),
    description: z.string().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
    cover: image().optional(),
    stage: z.enum(STAGES.map((s) => s.slug) as [string, ...string[]]).optional(),
  }),
});

export const collections = { posts };
