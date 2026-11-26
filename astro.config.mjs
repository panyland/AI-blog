// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { remarkFigure, remarkNoPlaceholders } from './src/utils/remark-figure.mjs';

// GitHub Pages:
//   - User site (https://<user>.github.io):       site: 'https://<user>.github.io', base: '/'
//   - Project site (https://<user>.github.io/<repo>): site: 'https://<user>.github.io', base: '/<repo>'
export default defineConfig({
  site: 'https://example.github.io',
  base: '/',
  integrations: [sitemap()],
  // Old topic pages, replaced by the learning path.
  redirects: {
    '/topics': '/path/',
    '/topics/machine-learning': '/path/',
    '/topics/mathematics': '/path/',
    '/topics/data-science': '/path/',
  },
  markdown: {
    remarkPlugins: [remarkMath, remarkFigure, remarkNoPlaceholders],
    rehypePlugins: [rehypeKatex],
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark' },
    },
  },
});
