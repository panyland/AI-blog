export const SITE_TITLE = 'All About AI';
export const SITE_DESCRIPTION = 'A path from linear algebra to LLMs and AI agents, one stage at a time, explained in plain words.';
export const AUTHOR = 'Paavo';

// The learning path, in reading order. A post joins a stage with `stage: <slug>` in its frontmatter.
export const STAGES = [
  {
    slug: 'foundations',
    title: 'Foundations',
    blurb: 'The core ideas of linear algebra and differential and integral calculus.',
  },
  {
    slug: 'statistics',
    title: 'Probability and Statistics',
    blurb: 'Learning from data and dealing with uncertainty.',
  },
  {
    slug: 'optimization',
    title: 'Optimization',
    blurb: 'Gradients, convexity and the algorithms that make AI models learn.',
  },
  {
    slug: 'classical-ml',
    title: 'Classical ML',
    blurb: 'Regression, decision trees, support vector machines and more.',
  },
  {
    slug: 'deep-learning',
    title: 'Deep Learning',
    blurb: 'Artificial neural networks layer by layer.',
  },
  {
    slug: 'llms-agents',
    title: 'LLMs and AI Agents',
    blurb: 'Transformers, large language models and the agents built on top of them.',
  },
] as const;
