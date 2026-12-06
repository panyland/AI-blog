// Remark plugins for posts.

/** A standalone image with a title, ![alt](./x.svg "Caption"), becomes <figure> with a <figcaption>. */
export function remarkFigure() {
  return (tree) => {
    walk(tree, (node) => {
      if (node.type !== 'paragraph' || node.children.length !== 1) return;
      const [image] = node.children;
      if (image.type !== 'image' || !image.title) return;
      const caption = image.title;
      image.title = null;
      node.data = { hName: 'figure' };
      node.children = [
        image,
        { type: 'paragraph', data: { hName: 'figcaption' }, children: [{ type: 'text', value: caption }] },
      ];
    });
  };
}

/**
 * Prefix site-relative links in posts with the configured base, so posts can link to "/posts/vectors/"
 * and still work when the site is served from a sub-folder (GitHub Pages project sites).
 */
export function remarkBaseLinks(base = '/') {
  const prefix = base.replace(/\/$/, '');
  return (tree) => {
    if (!prefix) return;
    walk(tree, (node) => {
      if (node.type === 'link' && node.url.startsWith('/') && !node.url.startsWith('//') && !node.url.startsWith(prefix + '/')) {
        node.url = prefix + node.url;
      }
    });
  };
}

function walk(node, visit) {
  visit(node);
  for (const child of node.children ?? []) walk(child, visit);
}
