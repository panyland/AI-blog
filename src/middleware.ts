import { defineMiddleware } from 'astro:middleware';

// In dev, Astro serves images with a one-year cache header, so the browser keeps showing a figure after it has been
// re-rendered. Make the browser check for a new version on every load instead. Production builds are unaffected.
export const onRequest = defineMiddleware(async (context, next) => {
  const response = await next();
  if (import.meta.env.DEV && context.url.pathname.endsWith('/_image')) {
    response.headers.set('cache-control', 'no-cache');
  }
  return response;
});
