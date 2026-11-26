/** Prefix an internal path with the configured base, e.g. url('/posts/foo/') -> '/blog/posts/foo/'. */
export function url(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}/${path.replace(/^\//, '')}`;
}
